# Security Checklist

## Authentication and authorization
- [x] Passwords are hashed using scrypt.
- [x] Authentication tokens are signed and verified.
- [x] Protected routes require authentication.
- [x] Role-based access is enforced on the server.
- [x] Users can only access their own bookings and data.

## Ticket security
- [x] QR tickets use signed HMAC-SHA256 tokens.
- [x] Ticket tokens are verified before check-in.
- [x] Forged and modified tokens are rejected.
- [x] Tickets for another event are rejected.
- [x] Cancelled and refunded bookings cannot be checked in.
- [x] Duplicate scans are rejected.
- [x] Concurrent scans admit only one check-in.

## API protection
- [x] Login requests are rate limited by IP.
- [x] Check-in requests are rate limited by IP.
- [x] Security headers are applied to HTTP responses.
- [x] Errors do not expose stack traces.

## Configuration and deployment
- [x] Secrets are provided through environment variables.
- [x] `.env` files are excluded from Git.
- [x] `.env.example` contains placeholders only.
- [ ] Production secrets are configured in the deployment environment.
- [ ] Production uses HTTPS.
- [ ] Production database backups are configured.

## Verification
- [x] Automated tests cover forged ticket tokens.
- [x] Automated tests cover duplicate scans.
- [x] Automated tests cover cancelled tickets.
- [x] Automated tests cover wrong roles.
- [x] Automated tests cover concurrent check-ins.
- [x] Full test suite passes.