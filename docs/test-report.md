# Test & Verification Report

This report documents the automated verification results across the **Backend Unit/Integration/Concurrency Suite**, **Frontend Component & App Integration Suite**, **TypeScript Compilation**, and **Full-Stack Playwright End-to-End Verification**.

## Summary Matrix

| Suite | Runner | Test Files | Tests Passed | Line / Stmt Coverage | Status |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Backend Unit & API** | Vitest + Supertest | 11 | 52 / 52 | 92.97% | Passed |
| **Frontend UI & Integration** | Vitest + React Testing Library | 6 | 10 / 10 | 87.59% | Passed |
| **Full-Stack Browser E2E** | Playwright Core (Chromium/Edge) | 1 | All 9 E2E flows | Live API + DB | Passed (0 errors) |
| **Static Type Checking** | `tsc --noEmit` (Backend & Frontend) | — | — | — | Passed |
| **Production Build** | `tsc` + `vite build` | — | — | — | Passed |

---

## 1. Backend Test Suite (`npm --prefix backend run test:coverage`)

- **Total Test Files:** 11 passed (11)
- **Total Tests:** 52 passed (52)
- **Statement / Line Coverage:** **92.97%**
- **Branch Coverage:** **83.73%**
- **Function Coverage:** **96.66%**

### Covered Scenarios & Suites
1. **Domain Rules (`tests/unit/eventRules.test.ts`, `tests/unit/bookingRules.test.ts`)**
   - Integer-cents conversion (`toCents` / `fromCents`) eliminating IEEE-754 floating-point drift (`49.99 * 3 === 149.97`).
   - Validation of required event fields, ISO-8601 date strings, whole-number seat capacities, and `add-seats` bounds (`>= 1`).
   - Ticket count validation (whole integer `>= 1`, rejects `0`, negatives, floats, strings).
   - Past-event booking rejection (`dateTime <= now`).
   - Over-capacity and sold-out booking rejection (`tickets > seatsAvailable`).
   - Cancellation ownership, single-cancel idempotency, and pre-show cutoff enforcement.
2. **Service Layer (`tests/unit/authService.test.ts`, `tests/unit/eventService.test.ts`, `tests/unit/bookingService.test.ts`)**
   - Password hashing (`bcryptjs`), stripping `passwordHash` from public DTOs, admin privilege-escalation guard.
   - Multi-criteria search query parsing (`minPrice <= maxPrice`, `startDate <= endDate`, invalid numeric/date guards).
   - `canCancel` flag computation and price formatting.
3. **SQLite Persistence & Atomic Transactions (`tests/integration/repositories.test.ts`)**
   - File-backed SQLite persistence across connection reopenings with `WAL` journal mode and `foreign_keys = ON`.
   - Case-insensitive unique `email` and `event_code` indexes.
   - Booking history snapshot preservation via `ON DELETE SET NULL` when an admin deletes an event.
4. **REST API Integration (`tests/integration/auth.api.test.ts`, `events.api.test.ts`, `bookings.api.test.ts`, `edgeCases.api.test.ts`)**
   - Auth registration, duplicate email `409`, login `200`/`401`, protected `/api/auth/me` `401`.
   - Admin RBAC enforcement (`401` unauthenticated, `403` non-admin) across `POST/PUT/DELETE /api/events` and `POST /api/events/:id/add-seats`.
   - `PUT /api/events/:id` allows updating an event while keeping its own `eventCode` and rejects collisions with other events (`409`).
   - `GET /api/events` strictly returns upcoming events (`dateTime > now`) sorted chronologically.
   - `GET /api/events/search` filters by `name`, `venue`, `category` (single & multi), `region` (`india` / `outside_india`), `startDate`/`endDate`, `minPrice`/`maxPrice`, `availableOnly`, and `sort`.
   - Booking price-lock invariant (subsequent admin price updates do not alter historical booking totals).
   - Malformed JSON (`400`), invalid JWT (`401`), missing IDs (`404`), `/api/health` (`200`), `/api/docs.json` (`200`), and idempotent database seeding.
5. **Race Condition & Concurrency Stress Test (`tests/integration/concurrency.api.test.ts`)**
   - 10 concurrent `POST /api/events/:id/book` HTTP requests racing simultaneously via `Promise.all` for 4 remaining tickets:
     - Exactly **4** requests succeed (`201 Created`).
     - Exactly **6** requests are rejected (`409 Conflict`).
     - Final `seatsAvailable` equals `0` (zero overselling).

---

## 2. Frontend Test Suite (`npm --prefix frontend run test:coverage`)

- **Total Test Files:** 6 passed (6)
- **Total Tests:** 10 passed (10)
- **Statement / Line Coverage:** **87.59%** (92.86% components, 92.52% pages)

### Covered Component & Integration Flows
- `AuthPage.test.tsx`: Login form submission, accessible password unmask toggle (`aria-pressed`), registration tab switching, and 1-click demo login.
- `EventsDashboard.test.tsx`: Rendering upcoming events, strictly disabling `"Book"` buttons when `seatsAvailable === 0` or `dateTime <= now`, and category + `In India` / `Outside India` filter pills.
- `BookingModal.test.tsx`: Quantity stepper controls, live total recalculation (`$49.50` -> `$148.50`), booking confirmation, and reference pass rendering.
- `MyBookingsPage.test.tsx`: Isolating `"Cancel Booking"` to cancellable bookings only and confirming cancellation via dialog.
- `AdminConsolePage.test.tsx`: Creating events via modal, adding seats (`+50`), and deleting events with confirmation.
- `App.test.tsx`: Full multi-tab navigation, advanced filters panel, Event Details modal, E-Ticket Pass modal, theme toggling, and sign-out state cleanup.

---

## 3. End-to-End Browser Verification (`node e2e/verify-and-capture.mjs`)

Executed against live Express + file-backed SQLite backend and Vite dev server using headless Chromium/Edge:
- Verified Demo Member login, disabled Sold Out buttons, category filtering, 2-ticket booking & live total calculation, confirmed booking reference pass, My Bookings QR pass rendering, booking cancellation & inventory restoration, Demo Admin login, Admin event creation & `+50` seat top-up, persistence across full browser reload, and Dark/Light theme switching.
- Result: **PASSED with 0 console errors and 0 uncaught page errors.**
