import test from 'node:test';
import assert from 'node:assert/strict';
import {
  signTicketToken,
  verifyTicketToken,
} from '../src/lib/ticketToken.js';

const secret = 'test-ticket-secret-that-is-long-enough';

test('ticket token contains only the booking reference and issue time', () => {
  const token = signTicketToken('ABC12345', secret, {
    now: () => 1_800_000_000_000,
  });

  const claims = verifyTicketToken(token, secret);

  assert.deepEqual(claims, {
    reference: 'ABC12345',
    iat: 1_800_000_000,
  });
});

test('rejects a token signed with another secret', () => {
  const token = signTicketToken('ABC12345', secret);

  assert.equal(verifyTicketToken(token, 'another-long-enough-secret'), null);
});

test('rejects an edited ticket token', () => {
  const token = signTicketToken('ABC12345', secret);
  const parts = token.split('.');
  parts[1] = Buffer.from(
    JSON.stringify({ reference: 'FAKE1234', iat: 1_800_000_000 }),
  ).toString('base64url');

  assert.equal(verifyTicketToken(parts.join('.'), secret), null);
});

test('rejects malformed tokens', () => {
  assert.equal(verifyTicketToken('not-a-ticket', secret), null);
});
