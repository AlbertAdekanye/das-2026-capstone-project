# AI log

Every time you give an AI tool a significant prompt, add an entry. Three lines each.
"Nothing was wrong" is allowed, but it is rarely true. Your instructor will read this.

## Build 1

### Prompt 1: Review and improve the ID/reference generator
- **What I asked:** Review the Build 1 implementation against `docs/build-1.md`, particularly the ID and booking-reference generator, and identify missing requirements.
- **What came back:** The review identified that the existing generator exported `referenceCode()` instead of the required `newReference()`. It proposed renaming the function, preserving backward compatibility, validating the requested reference length, and adding automated tests.
- **What was wrong (or "nothing"):** The original comment incorrectly suggested that `Math.random()` would be suitable for generating booking references. The implementation also lacked direct tests for UUID generation, custom reference lengths, and invalid inputs. I retained `referenceCode()` as an alias to avoid breaking existing imports and verified the changes with the full test suite.

## Build 2

### Prompt 1: Build 2 prompt (docs/build-2.md)
- **What I asked:** Implement the Build 2 requirements for event search, filtering, sorting, publishing and unpublishing, with automated tests covering the acceptance criteria.
- **What came back:** Event search and filtering by text, city, date and price; merge-sort ordering; publishing and unpublishing logic; and domain and API tests.
- **What was wrong (or "nothing"):** The initial date validation relied on JavaScript's Date parser, which can normalize impossible dates such as 2026-02-30 instead of rejecting them. I added explicit calendar-date validation and tests for impossible dates and invalid prices.

### Prompt 2: Review and correct Build 2 edge cases
- **What I asked:** Review the Build 2 implementation against its acceptance criteria, especially same-day date sorting, unpublishing, invalid dates and ensuring search operations do not mutate the original event list.
- **What came back:** Updated date sorting to use title order for events on the same calendar day, unpublishing support, and additional regression tests.
- **What was wrong (or "nothing"):** The initial date sort compared full timestamps, which could put two events on the same day in time order rather than title order as required. I corrected the comparator and updated the API and domain tests. I also added a test confirming filtering does not mutate the original summaries.

## Build 3

### Prompt 1: Build 3 prompt (docs/build-3.md)
- **What I asked:** Add the architecture diagrams, booking state machine, Node HTTP router/server, configuration, startup script, and tests.
- **What came back:** A layered architecture document, explicit booking transitions, static-file HTTP server, `/health` route, startup configuration, and `node:test` coverage.
- **What was wrong (or "nothing"):** The first server draft relied on an implicit response/request property for HEAD handling and had redundant error-status logic; both were simplified. Added a regression test proving static requests cannot escape `public/`.

## Build 4

### Prompt 1: Build 4 prompt (docs/build-4.md)
- **What I asked:** The Build 4 prompt: an in-memory repository, event and booking services, a mock payment gateway, the API routes, `docs/api-examples.md` and API tests that start the real server.
- **What came back:** `src/repositories/memory.js`, `src/services/eventService.js`, `src/services/bookingService.js`, `src/lib/mockPaymentGateway.js`, `src/http/routes.js`, wiring in `src/server.js`, an error-code-to-status map in `src/http/app.js`, `docs/api-examples.md` and `test/api.test.js`.
- **What was wrong (or "nothing"):** In the Build 3 code, every DomainError came back as 400, so `SOLD_OUT` and `NOT_FOUND` would have had the wrong status; added one code-to-status map in `app.js`. The validation helpers lived privately inside `inventory.js`, so reusing them meant moving them to `src/domain/validation.js` rather than copying. Known gap left on purpose: two bookings at the same moment can both take the last seat (Build 5). *(My own review: add what you find when you read the code.)*
- **Rules I was unsure about:** whether `venue` is required (kept optional, as in Build 2); whether a stranger paying someone else's booking should get 403 or 404 (chose 403 `FORBIDDEN`); added `unpublish`, `GET /api/events/:id` and `GET /api/bookings/:reference`, which the prompt did not list but S04 and the curl examples need.

## Build 5

### Prompt 1: move to SQLite and reproduce the problem (docs/build-5.md)
- **What I asked:** `src/db/schema.sql` and `src/db/connection.js` on `node:sqlite`, a SQLite repository with the same methods as `memory.js`, `scripts/seed.js`, and `scripts/oversell-demo.js` firing 50 bookings at the last seat with `Promise.all`.
- **What came back:** The schema (users, events, ticket_tiers, bookings with PRIMARY KEY, FOREIGN KEY, UNIQUE and CHECK, including `CHECK (sold >= 0 AND sold <= capacity)`), `src/repositories/sqlite.js` with prepared `?` statements, the seed and oversell scripts, and `seed`/`oversell` in `package.json`.
- **What was wrong (or "nothing"):** The CHECK on `sold` did **not** catch the bug: every racing request saved `sold = 9 + 1 = 10`, so the column looked right while 50 bookings existed for 1 seat (a lost update). The demo had to count rows in `bookings`, not just read `sold`. SQLite also ignores FOREIGN KEY unless `PRAGMA foreign_keys = ON` is set on every connection. There is no signup yet, so bookings would fail their FOREIGN KEY on `users`; the repository inserts a bare user row the first time an id is seen (`INSERT OR IGNORE`).
- **Rules I was unsure about:** whether `users` should exist before Build 7 (kept it, with name, email and role empty for now).

### Prompt 2: fix it
- **What I asked:** Reserve seats with one atomic UPDATE and use the changed-row count; add `test/oversell.test.js`; show the demo before and after.
- **What came back:** `reserveSeats` and `releaseSeats` in both repositories, `bookingService.book` using `reserveSeats` instead of read-check-write, `cancel` using `releaseSeats`, and the oversell test. Demo before: 50 succeeded, 59 bookings for 10 seats. After: 1 succeeded, 49 `SOLD_OUT`, 10 bookings for 10 seats.
- **Why a lock variable or a second check does not work:** A second check reads the same stale number, because every request can read before any of them writes; checking twice only makes the gap smaller, not gone. A lock variable lives in one Node process, so a second server process (or a script writing to the same database) never sees it, and a forgotten unlock after an error blocks every later booking.
- **What was wrong (or "nothing"):** If saving the booking failed after the seat was taken, the seat stayed taken forever; added a `releaseSeats` in a `catch`. I checked that the test fails without the fix by putting the Build 4 lines back: all 4 oversell tests failed, then passed again with the fix. Known gap for Build 8: two cancel requests at the same moment could both pass the status check (refunds must release seats exactly once).


## Build 6

### Prompt 1: Implement the attendee frontend
- **What I asked:** Build the event browsing, filtering, event detail, ticket booking and mock payment experience using the approved React, Vite and Tailwind stack.
- **What came back:** A React frontend connected to the existing mock API, with sold-out states, checkout countdown and declined-payment retry.
- **What was wrong (or "nothing"):** The original course brief required plain HTML, CSS and JavaScript without a framework. React and Tailwind were used following the team's explicit decision. This deviation is documented in `docs/build-6.md`. The mock API remains the data boundary; payments are simulated.

### Prompt 2: Integrate the React production build
- **What I asked:** Serve the built React application through the Node HTTP server, support direct event routes and preserve 404 responses for missing assets and unknown API routes.
- **What came back:** SPA fallback support in `src/http/app.js`, production build configuration in `src/server.js`, and HTTP tests for these behaviours.
- **What was wrong (or "nothing"):** An initial test expected the title "Event Ticketing", but the actual document title was "Event Tickets". The assertion was corrected. The first server start also encountered `EADDRINUSE` because port 3000 was already occupied. This was a port conflict, not an application failure.

### Verification
- `npm test`: 233 passed, 0 failed.
- Production build completed successfully, with a non-fatal bundle-size warning.
- Production browser checks confirmed the homepage, event routes and booking/payment flow worked.

## Build 7

### Prompt 1: Implement authentication, authorization and user roles
- **What I asked:** Implement the Build 7 backend requirements in `docs/build-7.md`: user signup and login, secure password hashing with scrypt, signed authentication tokens, organizer/attendee/staff roles, ownership checks and protected API routes.
- **What came back:** Authentication services, password hashing, token generation and verification, role-based authorization, ownership validation, protected routes and automated tests for authentication and access control.
- **What was wrong (or "nothing"):** Authentication needed more than checking whether a token existed. I verified that invalid tokens, modified token payloads, unsupported signing algorithms and expired tokens were rejected. I also tested that attendees could not access organizer-only operations and users could not access another user's bookings.

### Prompt 2: Connect the React frontend to the real Build 7 API
- **What I asked:** Replace the remaining mock-data behaviour with real API integration and implement the login, attendee ticket and organizer dashboard experiences, including loading, error and empty states.
- **What came back:** Login and account integration, role-aware navigation, real API requests, attendee booking views, organizer event management and frontend handling for loading, errors and empty results.
- **What was wrong (or "nothing"):** The initial connected frontend displayed "No events found" because the SQLite database did not contain published events. The events visible in the old mock data were not automatically available through the real API. I seeded test events into the database and verified that the frontend displayed the actual API data. I also checked that an attendee received an authorization error when attempting to access the organizer dashboard.

### Verification
- Verified invalid bearer tokens returned HTTP 401 with `UNAUTHENTICATED`.
- Tested role restrictions between attendee and organizer accounts.
- Verified real event data appeared in the frontend after database seeding.
- Tested booking display and declined-payment retry behaviour.
- Automated backend tests covered password hashing, token validation, roles and ownership checks.
- Created and pushed the Build 7 pull request: #53.

### Build 7 Outcome
Authentication, role-based access control and real API integration were implemented. The frontend was connected to the backend, and Build 7 was submitted for review through Pull Request #53.

## Build 8

### Prompt 1: Implement refunds, waitlist management and automatic expiry
- **What I asked:** Implement the Build 8 requirements for booking refunds, attendee waitlists, waitlist offers, booking expiry and background maintenance, with support in both SQLite and in-memory repositories and automated tests.
- **What came back:** A refund policy, idempotent refund processing, waitlist registration and acceptance, expiring offers, automatic release of seats from expired bookings, background maintenance, updated API routes and OpenAPI documentation, and expanded repository and service tests.
- **What was wrong (or "nothing"):** The implementation needed stronger consistency checks around waitlist transitions. An offer must not be accepted or expired if its associated waitlist entry is no longer in the expected `offered` state. I added checks in both repositories to prevent inconsistent transitions and ensure failed operations roll back safely.

### Prompt 2: Review Build 8 reliability and edge cases
- **What I asked:** Review the Build 8 implementation, particularly booking cancellation and refunds, payment idempotency, waitlist ownership, FIFO offer handling, booking expiry, database migration and background maintenance.
- **What came back:** A review of the booking service, waitlist service, maintenance service, server wiring, SQLite migration and schema. The review confirmed that the main state transitions and service connections were in place and identified a maintenance reliability concern.
- **What was wrong (or "nothing"):** If processing one expired booking fails, the current maintenance run stops processing the remaining bookings and waitlist offers. The next scheduled run can retry them, so this was treated as a reliability improvement rather than a release blocker. The review also confirmed that the production maintenance timer is cleared when the server closes.

### Verification
- `npm test`: 282 passed, 0 failed across 57 test suites.
- `npm run build --prefix .\event-ui`: production build completed successfully.
- `git diff --check`: passed.
- Committed as `b07b111` with message `feat: add refunds and ticket waitlist management`.
- Pushed `build-8` to GitHub.
- Created Pull Request #54 targeting `main`.

### Build 8 Outcome
Refunds, waitlist management, booking expiry and background maintenance were implemented and locally verified. The Build 8 branch was pushed successfully and submitted for review.

## Build 9

### Prompt 1: Implement signed QR ticket check-in
- **What I asked:** Help implement secure QR ticket tokens, staff-only check-in, duplicate scan prevention, and concurrent request protection.
- **What AI helped with:** Designed HMAC-SHA256 ticket tokens, check-in service validation, and atomic database updates.
- **What I learned:** A QR code should not be trusted just because it contains a booking reference. Its signature must be verified on the server.

### Prompt 2: Add API rate limiting and security headers
- **What I asked:** Add protection against repeated login and check-in requests, and improve HTTP security headers.
- **What AI helped with:** Implemented an IP-based rate limiter, security headers, and automated tests.
- **What I learned:** Rate limiting should be enforced on the server, not just in the frontend.

### Prompt 3: Integrate QR scanning into the frontend
- **What I asked:** Display signed QR tickets in My Tickets and provide a staff scanning interface.
- **What AI helped with:** Integrated QR generation, camera scanning, and the check-in API.
- **What I learned:** Frontend scanning is only an input mechanism. The backend must make the final security decision.

### What AI got wrong
- **What happened:** An initial error-handling change exposed error details for every domain error, which changed existing SOLD_OUT API responses and caused regression test failures.
- **How I caught it:** Existing API tests detected the unexpected response shape.
- **How I fixed it:** Restricted additional error details to duplicate check-in responses, preserving the existing API contract.
- **What I learned:** A new feature must not silently change established API behaviour. Regression tests are essential.