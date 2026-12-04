
import { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import {
  Alert,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { checkInTicket } from '../api/api.js';

export default function Staff() {
  const [eventId, setEventId] = useState('');
  const [activeEventId, setActiveEventId] = useState('');
  const [result, setResult] = useState(null);
  const [scanning, setScanning] = useState(false);

  const scannerRef = useRef(null);
  const busyRef = useRef(false);
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;

    return () => {
      activeRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!activeEventId) return undefined;

    let mounted = true;

    const scanner = new Html5QrcodeScanner(
      'ticket-qr-reader',
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
      },
      false,
    );

    scannerRef.current = scanner;

    scanner.render(
      async (decodedText) => {
        if (!mounted || busyRef.current) return;

        busyRef.current = true;
        setScanning(false);

        try {
          scanner.pause(true);
        } catch {
          // The scanner may already be paused.
        }

        if (activeRef.current) {
          setResult({
            type: 'info',
            message: 'Checking ticket...',
          });
        }

        try {
          const response = await checkInTicket({
            token: decodedText,
            eventId: activeEventId,
          });

          if (mounted && activeRef.current) {
            setResult({
              type: 'success',
              message: `Ticket ${response.reference} successfully checked in.`,
              checkedInAt: response.checkedInAt,
            });
          }
        } catch (error) {
          if (mounted && activeRef.current) {
            setResult(
              error.code === 'DUPLICATE'
                ? {
                    type: 'warning',
                    message: 'This ticket has already been checked in.',
                    checkedInAt: error.details?.checkedInAt,
                  }
                : {
                    type: 'error',
                    message: error.message || 'Could not check in this ticket.',
                  },
            );
          }
        } finally {
          busyRef.current = false;
        }
      },
      () => {
        // Ignore normal camera scanning errors while searching for a QR code.
      },
    );

    return () => {
      mounted = false;
      scannerRef.current = null;
      scanner.clear().catch(() => {});
    };
  }, [activeEventId]);

  function startEventScanning(event) {
    event.preventDefault();

    const id = eventId.trim();

    if (!id) return;

    setResult(null);
    setActiveEventId(id);
    setScanning(true);
  }

  function scanAnotherTicket() {
    setResult(null);

    try {
      scannerRef.current?.resume();
      setScanning(true);
    } catch {
      setResult({
        type: 'error',
        message: 'Could not restart the scanner. Please refresh the page.',
      });
    }
  }

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        Check-in
      </Typography>

      <Alert severity="info">
        Enter the event ID before scanning. Only valid paid tickets belonging
        to that event can be admitted.
      </Alert>

      <form onSubmit={startEventScanning}>
        <Stack spacing={2}>
          <TextField
            label="Event ID"
            value={eventId}
            onChange={(event) => setEventId(event.target.value)}
            fullWidth
            required
            helperText="Enter the event ID for the tickets you are checking."
          />

          <Button type="submit" variant="contained">
            Start scanning
          </Button>
        </Stack>
      </form>

      {activeEventId && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h6" gutterBottom>
            Scan ticket QR code
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Event: {activeEventId}
          </Typography>

          <div id="ticket-qr-reader" />

          <Typography variant="caption" color="text.secondary">
            Allow camera access when your browser requests it.
          </Typography>
        </Paper>
      )}

      {result && (
        <Alert severity={result.type}>
          <Stack spacing={1}>
            <Typography>{result.message}</Typography>

            {result.checkedInAt && (
              <Typography variant="body2">
                Check-in time: {new Date(result.checkedInAt).toLocaleString()}
              </Typography>
            )}

            <Button
              size="small"
              variant="outlined"
              onClick={scanAnotherTicket}
              disabled={scanning}
              sx={{ alignSelf: 'flex-start' }}
            >
              Scan another ticket
            </Button>
          </Stack>
        </Alert>
      )}
    </Stack>
  );
}
