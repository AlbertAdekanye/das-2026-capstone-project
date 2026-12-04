import { DomainError } from '../domain/errors.js';
import { verifyTicketToken } from '../lib/ticketToken.js';

export function createCheckinService({
  repository,
  ticketTokenSecret,
  now = () => new Date(),
}) {
  async function checkIn({ token, eventId }) {
    if (
      typeof token !== 'string' ||
      !token.trim() ||
      typeof eventId !== 'string' ||
      !eventId.trim()
    ) {
      throw new DomainError(
        'VALIDATION',
        'A ticket token and event ID are required',
      );
    }

    const claims = verifyTicketToken(token, ticketTokenSecret);

    if (!claims) {
      throw new DomainError('INVALID', 'This ticket is invalid');
    }

    const booking = await repository.findBookingByReference(
      claims.reference,
    );

    if (!booking || booking.eventId !== eventId) {
      throw new DomainError(
        'INVALID',
        'This ticket is not valid for this event',
      );
    }

    if (booking.status === 'checked_in' || booking.checkedInAt) {
      throw new DomainError(
        'DUPLICATE',
        'This ticket has already been checked in',
        { checkedInAt: booking.checkedInAt },
      );
    }

    if (booking.status !== 'paid') {
      throw new DomainError(
        'INVALID',
        'Only paid tickets can be checked in',
      );
    }

    const checkedInAt = now().toISOString();

    const result = await repository.checkInBooking(
      claims.reference,
      eventId,
      checkedInAt,
    );

    if (!result) {
      const latest = await repository.findBookingByReference(
        claims.reference,
      );

      if (latest?.status === 'checked_in') {
        throw new DomainError(
          'DUPLICATE',
          'This ticket has already been checked in',
          { checkedInAt: latest.checkedInAt },
        );
      }

      throw new DomainError(
        'INVALID',
        'This ticket can no longer be checked in',
      );
    }

    return {
      reference: result.reference,
      eventId: result.eventId,
      status: result.status,
      checkedInAt: result.checkedInAt,
    };
  }

  return { checkIn };
}
