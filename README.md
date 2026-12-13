# EventHub — Event Ticket Booking System

A full-stack **Event Ticket Booking System** engineered with **Strict Test-Driven Development (Red-Green-Refactor)**, **Clean Layered Architecture (SOLID)**, **Concurrency-Safe SQLite Transactions**, and an accessible **React + Tailwind CSS** Single Page Application.

Built for the **Incubyte TDD Kata**.

---

## Key Highlights & Engineering Craftsmanship

- **Zero-Oversell Atomic Booking Engine**: Uses SQLite in **WAL (Write-Ahead Logging)** mode with `IMMEDIATE` transactions and conditional SQL seat guards (`WHERE id = ? AND seats_available >= ? AND date_time > ?`), verified by parallel `Promise.all` concurrency stress tests.
- **Exact Monetary Arithmetic**: Stores all prices in integer cents (`ticket_price_cents`, `unit_price_cents`, `total_price_cents`) to eliminate IEEE-754 floating-point drift (e.g., `49.99 × 3 = 149.97`), locking ticket prices at booking time so later admin edits never mutate historical receipts.
- **Clean Architecture & SOLID Design**: Pure domain rules (`backend/src/domain/`), dependency-inverted repository interfaces (`backend/src/repositories/interfaces.ts`), cohesive services (`backend/src/services/`), thin Express controllers, and centralized error mapping (`backend/src/middleware/errorHandler.ts`).
- **Deterministic Time Injection (`Clock`)**: Services and endpoints accept an injectable `Clock` abstraction, enabling deterministic unit/integration tests for past-event guards, upcoming listings, and pre-start cancellation cutoffs without brittle sleeps.
- **Historical Audit Preservation**: Deleting an event frees its `eventCode` while preserving existing user booking records via `ON DELETE SET NULL` and snapshotted event metadata (`event_code`, `event_name`, `event_venue`, `event_date_time`).
- **Interactive OpenAPI / Swagger Documentation**: Live API playground served at `GET /api/docs` (and raw OpenAPI 3.0.3 JSON at `GET /api/docs.json`).
- **Modern Accessible React + Tailwind UI**: Native `<dialog>` top-layer modals, semantic ARIA landmarks and form validation (`:user-invalid`, `aria-invalid` post-interaction), deterministic SVG QR digital passes with print support, adaptive Light/Dark color schemes (`prefers-color-scheme` + `<meta name="color-scheme">` override), and 1-click Demo Member / Demo Admin logins.

---

## Application Screenshots

### 1. Authentication & Instant Demo Access
![Authentication Page](docs/screenshots/01-auth-page.png)

### 2. Upcoming Events Discovery & Region Filtering (All / In India / Outside India · Dark & Light Themes)
![Events Dashboard Dark](docs/screenshots/02-events-dashboard.png)
![Indian Events Filter](docs/screenshots/02b-india-events-filter.png)
![Events Dashboard Light](docs/screenshots/08-dashboard-light.png)

### 3. Ticket Booking Modal & Confirmed Digital Pass
![Booking Modal](docs/screenshots/03-booking-modal.png)
![Booking Confirmed](docs/screenshots/04-booking-confirmed.png)

### 4. My Bookings & Printable E-Ticket Pass
![My Bookings](docs/screenshots/05-my-bookings.png)
![Digital E-Ticket Pass](docs/screenshots/06-ticket-pass.png)

### 5. Admin Console (Event CRUD & Seat Top-Ups)
![Admin Console](docs/screenshots/07-admin-console.png)

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend API** | Node.js, TypeScript, Express, Helmet, CORS, Swagger UI (`swagger-ui-express`) |
| **Database** | SQLite via `better-sqlite3` (file-backed, WAL mode, Foreign Keys enabled) |
| **Auth & Security** | JWT (`jsonwebtoken`), Password Hashing (`bcryptjs`), RBAC Middleware |
| **Frontend SPA** | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons |
| **Testing** | Vitest, Supertest, React Testing Library, `@testing-library/user-event`, Playwright Core |
| **CI/CD** | GitHub Actions (`.github/workflows/ci.yml`) |

---

## Architecture Overview

```text
├── backend/
│   ├── src/
│   │   ├── domain/          # Pure entities, custom errors, Clock interface, Event & Booking rules
│   │   ├── repositories/    # Repository interfaces & better-sqlite3 implementations (WAL + Tx)
│   │   ├── services/        # AuthService, EventService, BookingService, Bcrypt/JWT providers
│   │   ├── middleware/      # JWT authentication, Admin RBAC, centralized errorHandler
│   │   ├── controllers/     # Thin HTTP request/response adapters
│   │   ├── routes/          # Express route definitions
│   │   ├── docs/            # OpenAPI 3.0.3 specification
│   │   ├── app.ts           # Dependency-injected Express app factory
│   │   ├── seed.ts          # Idempotent demo & event seeder (relative future dates)
│   │   └── server.ts        # Production HTTP entrypoint
│   └── tests/
│       ├── unit/            # Pure domain & mocked service tests
│       └── integration/     # Supertest + real file-backed SQLite API & concurrency tests
├── frontend/
│   └── src/
│       ├── api/             # Typed fetch API client
│       ├── components/      # EventCard, EventFilters, BookingModal, TicketPassModal, Admin modals
│       ├── pages/           # AuthPage, EventsDashboard, MyBookingsPage, AdminConsolePage
│       ├── utils/           # Currency/date formatters & deterministic SVG pass matrix generator
│       └── __tests__/       # Vitest + React Testing Library component & app integration tests
├── e2e/                     # Full-stack Playwright verification & screenshot script
├── docs/
│   ├── screenshots/         # Real captured UI screenshots
│   └── test-report.md       # Detailed test & coverage summary
└── prompts/
    └── session-transcript.jsonl  # Unedited AI session transcript
```

---

## REST API Reference

Interactive Swagger docs are available at **`http://localhost:4000/api/docs`** when running locally.

### Authentication (Public + Profile)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user (`{ name, email, password }`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT + profile |
| `GET` | `/api/auth/me` | Protected | Return current authenticated user profile |

### Events (Protected via Bearer JWT)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | User / Admin | List all upcoming events (`dateTime > now`) chronologically |
| `GET` | `/api/events/search` | User / Admin | Search by `q`, `name`, `venue`, `category`, `region` (`india` / `outside_india`), `startDate`, `endDate`, `minPrice`, `maxPrice`, `availableOnly`, `sort` |
| `GET` | `/api/events/:id` | User / Admin | Fetch details for a single event |
| `GET` | `/api/events/admin/all` | Admin only | List all events including past events for admin management |
| `POST` | `/api/events` | Admin only | Create event (enforces unique `eventCode` case-insensitively) |
| `PUT` | `/api/events/:id` | Admin only | Update event details (prevents colliding with another event's code) |
| `DELETE` | `/api/events/:id` | Admin only | Delete event (retains booking snapshots safely) |
| `POST` | `/api/events/:id/add-seats` | Admin only | Increment available seats (`{ seats: 50 }`) |

### Bookings (Protected via Bearer JWT)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events/:id/book` | User / Admin | Atomically book `{ tickets: N }` seats (rejects past events & oversells) |
| `GET` | `/api/bookings/me` | User / Admin | List logged-in user's bookings with locked price & `canCancel` flag |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Cancel booking before event start, returning tickets to event inventory |

---

## Local Setup & Running Instructions

### Prerequisites
- **Node.js** `>= 20` (tested on Node `v24.21.0`)
- **npm** `>= 10`

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/90053Ayush2007/Event-Ticket-Booking-System-.git
cd Event-Ticket-Booking-System-
npm run install:all
```

### 2. Configure Environment (Optional)
Default development values work out of the box. To customize backend settings:
```bash
cp backend/.env.example backend/.env
```

### 3. Seed Sample Data (Optional — Auto-Seeds on First Start)
When the backend starts on an empty database, it automatically seeds demo users and curated upcoming/past events (using relative future dates so events are always live). You can also trigger seeding explicitly:
```bash
npm run seed
```

#### Demo Credentials
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@eventhub.local` | `Admin@123` |
| **Member** | `user@eventhub.local` | `User@123` |

*(You can also sign in with one click using the **Demo Member** and **Demo Admin** buttons on the Sign In screen.)*

### 4. Start Both Backend & Frontend
```bash
npm run dev
```
- **Frontend SPA**: `http://localhost:5173`
- **Backend API**: `http://localhost:4000`
- **Swagger Docs**: `http://localhost:4000/api/docs`

Or run them individually in separate terminals:
```bash
# Terminal 1 — Backend API
npm --prefix backend run dev

# Terminal 2 — Frontend Vite SPA
npm --prefix frontend run dev
```

---

## Running Tests & Coverage

```bash
# Run all backend & frontend tests
npm test

# Run with coverage reports
npm run test:coverage

# Type-check & production build
npm run typecheck
npm run build
```

See the full detailed verification report in [docs/test-report.md](docs/test-report.md):
- **Backend**: `54 / 54` tests passing (`93%+` statement/line coverage)
- **Frontend**: `10 / 10` tests passing (`87.59%` statement/line coverage)
- **E2E Browser Verification** (`node e2e/verify-and-capture.mjs`): All user, India/Outside-India filter, and admin flows verified in headless Chromium/Edge with **0** console/page errors.

---

## Deploying on Render (Blueprint)

This repository includes [`render.yaml`](render.yaml) for zero-config single-service Render deployment:
1. In Render, choose **New + -> Blueprint** and select this GitHub repository.
2. Render automatically detects [`render.yaml`](render.yaml), builds both the backend and React SPA (`npm run install:all && npm run build`), starts the unified Express server (`npm start`), runs health checks on `/api/health`, and auto-seeds demo accounts and curated Indian + international events (`AUTO_SEED=true`).

---

## My AI Usage

Transparency is an essential part of software craftsmanship. Below is a clear account of how AI tools were used during this project:

### Tools Used
- **Antigravity (Gemini)** — AI coding assistant used inside the workspace during architecture planning, TDD implementation, test authoring, and debugging.
- **`modern-web-guidance` skill** — Official local web-standards reference guides retrieved for native `<dialog>`, accessible `<form>` validation, `<article>` cards, and `light dark` color schemes.

### How AI Was Used
1. **Architecture & Edge-Case Brainstorming**: Used AI to design the Clean Architecture layers (`domain` / `repositories` / `services` / `controllers`), surface subtle edge cases (integer cents precision to prevent IEEE-754 price rounding bugs, `PUT` event-code uniqueness ignoring self, relative seed timestamps, and SQLite `IMMEDIATE` transaction locking), and plan the UI component tree.
2. **Strict TDD Red-Green-Refactor Assistance**: Used AI to scaffold failing Vitest unit/integration/React Testing Library tests first (**RED**), write minimal clean TypeScript modules to turn suites **GREEN**, and perform focused **REFACTOR** passes (such as extracting search filter parsers). Every commit explicitly lists AI co-authorship via `Co-authored-by`.
3. **Accessibility & UI Polish**: Queried `modern-web-guidance` guides before writing frontend components to ensure native `<dialog>` top-layer modals, proper `<label>` associations, non-premature error announcements (`:user-invalid`), and `light-dark()` color tokens worked properly.
4. **Debugging & Full-Stack Verification**: Collaborated with AI to diagnose React JSX `autoCorrect` casing warnings, eliminate duplicate modal button labels, resolve a missing `/favicon.ico` 404 caught by Playwright console assertions, and automate screenshot capture.

### Reflection on AI Impact
Using AI as an interactive pair programmer dramatically accelerated boilerplate setup, test matrix completeness (especially concurrency and negative boundary testing), and accessibility conformance. Crucially, maintaining a strict **Red-Green-Refactor** gate and verifying every flow with real Supertest + file-backed SQLite integration tests and live Playwright browser execution ensured that every AI-assisted module was independently validated, cleanly structured, and well-understood.

Full unedited AI session logs are archived in [`prompts/session-transcript.jsonl`](prompts/session-transcript.jsonl).
