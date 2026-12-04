import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Alert,
  Button,
  Chip,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useMyBookings } from '../hooks/useMyBookings.js';
import { formatDate, formatMoney } from '../lib/format.js';

const STATUS_COLOR = {
  paid: 'success',
  checked_in: 'success',
  pending: 'warning',
  cancelled: 'default',
  refunded: 'default',
};

function TicketQRCode({ token }) {
  const [qrCode, setQrCode] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    if (!token) return undefined;

    QRCode.toDataURL(token, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) setQrCode(url);
      })
      .catch(() => {
        if (!cancelled) setError('Could not generate your ticket QR code.');
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  if (!token) return null;

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (!qrCode) {
    return <Typography variant="body2">Generating QR code...</Typography>;
  }

  return (
    <Stack spacing={1} sx={{ alignItems: 'flex-start', mt: 2 }}>
      <Typography variant="subtitle2">Your entry QR code</Typography>
      <img
        src={qrCode}
        alt="Ticket entry QR code"
        width="220"
        height="220"
        style={{ maxWidth: '100%' }}
      />
      <Typography variant="caption" color="text.secondary">
        Present this QR code to staff at the entrance.
      </Typography>
    </Stack>
  );
}

export default function MyTickets() {
  const { bookings, status, error } = useMyBookings();

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        My tickets
      </Typography>

      {status === 'loading' && (
        <Typography role="status">Loading your tickets...</Typography>
      )}

      {status === 'error' && (
        <Alert severity="error">
          Could not load your tickets. {error}
        </Alert>
      )}

      {status === 'empty' && (
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography role="status">You have no tickets yet.</Typography>
          <Button component={RouterLink} to="/" variant="contained">
            Find an event
          </Button>
        </Stack>
      )}

      {status === 'ready' && (
        <Stack
          component="ul"
          spacing={2}
          sx={{ listStyle: 'none', p: 0, m: 0 }}
        >
          {bookings.map((b) => (
            <Paper key={b.reference} component="li" variant="outlined" sx={{ p: 2 }}>
              <Stack
                direction="row"
                spacing={2}
                sx={{
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                }}
              >
                <div>
                  <Typography variant="h6" component="h2">
                    {b.event.title}
                  </Typography>

                  <Typography color="text.secondary">
                    {b.event.venue}, {b.event.city} · {formatDate(b.event.startsAt)}
                  </Typography>

                  <Typography sx={{ mt: 1 }}>
                    {b.quantity} × {b.tierName} · {formatMoney(b.amountCents)}
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    Reference <strong>{b.reference}</strong>
                  </Typography>
                </div>

                <Chip
                  label={b.status}
                  color={STATUS_COLOR[b.status] ?? 'default'}
                  size="small"
                />
              </Stack>

              {b.status === 'paid' && (
                <TicketQRCode token={b.ticketToken} />
              )}

              {b.status === 'checked_in' && (
                <Alert severity="success" sx={{ mt: 2 }}>
                  This ticket has already been used for entry.
                </Alert>
              )}
            </Paper>
          ))}
        </Stack>
      )}
    </Stack>
  );
}