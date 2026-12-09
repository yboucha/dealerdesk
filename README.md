# DealerDesk

A local web app for managing a car dealership’s inventory, leads, sales, and appointments.

![DealerDesk dashboard](docs/screenshot.png)
<!-- TODO: Add a real screenshot or GIF (e.g. docs/screenshot.png). -->

## Features

Implemented in the current codebase:

- JWT login (`/login`) and authenticated API routes.
- Dashboard with real API-backed metrics: revenue/expenses/cars sold summary, inventory health score, lead flow (Sankey), inventory by brand, upcoming appointments, and sales performance (`7d`/`30d`/`12m`).
- Inventory management: list/filter/search/paginate cars, create/edit/delete (role-limited), image upload, and car detail page.
- Sales management: list/create/delete sales; creating/completing/cancelling a sale updates car status in a transaction.
- Customers: list/create/edit/delete (role-limited delete), customer detail view with related sales/appointments.
- Appointments: week/list views, create/edit/delete (role-limited delete).
- Purchases and suppliers: list/create/edit/delete (role-limited).
- Employees: list users; admin-only create/edit/delete users.
- Reports page: charts and CSV export of recent sales (client-side CSV generation).
- Settings page: local theme preference and local dealership/profile form state (no backend persistence for these settings).
- Command palette (`Ctrl/Cmd+K`) and keyboard navigation shortcuts (`/`, `g d`, `g i`).
- Seed script that populates demo data only when the database is empty.

## Architecture

```mermaid
flowchart LR
    U[Browser] -->|HTTP :5173| C[Vite dev server<br/>React SPA]
    C -->|REST /api + JWT| S[Express API :4000]
    S -->|Prisma Client| DB[(PostgreSQL 16)]
    S -->|multer disk storage| FS[(Uploads volume<br/>/app/uploads)]
    S -->|/uploads/* static files| U
    A[Adminer :8080] --> DB
```

### Main components

- `client/`: React + Vite single-page app. Routing is in `src/App.jsx`; layout/shell in `src/layouts/AppLayout.jsx`; pages in `src/pages/`. Data fetching uses TanStack Query against the REST API (`src/api/client.js`).
- `server/`: Express API (`src/index.js`) with route modules under `src/routes/`. Auth uses JWT (`src/lib/auth.js`, `src/middleware/auth.js`). Request validation uses Zod in routes. Errors are normalized by `src/middleware/error.js`.
- `server/prisma/`: Prisma schema and seed script. `schema.prisma` defines users, cars, customers, sales, appointments, suppliers, purchases, and leads.
- PostgreSQL stores application data. Uploaded images are stored on a Docker volume and served by Express at `/uploads`.

### Data flow

1. User signs in via `POST /api/auth/login`; the API returns a JWT and user payload.
2. The client stores the token in `localStorage` (`dd_token`) and sends it as `Authorization: Bearer <token>`.
3. Protected routes use `requireAuth`; role checks use `requireRole`.
4. Page actions call REST endpoints (e.g. `/api/cars`, `/api/sales`). Sales mutations run in Prisma transactions and update related car status (`SOLD`/`RESERVED`/`AVAILABLE`).
5. Dashboard cards read aggregate endpoints under `/api/dashboard/*`.

## Design Decisions and Tradeoffs

- **Local Docker Compose setup:** `db`, `server`, `client`, and `adminer` run together for a reproducible local environment. Tradeoff: the client and server run in dev mode (`vite`, `nodemon`), not as production builds.
- **Prisma `db push` on server start:** the server waits for DB readiness, runs `prisma db push`, then seeds and starts. This is convenient for local setup. Tradeoff: no versioned migration history is applied at runtime; `migrate` scripts exist but are not the default Docker startup path.
- **Monolithic frontend pages/layout:** page logic is mostly page-local, with shared UI pieces in `components/ui` and `components/dashboard`. Tradeoff: some pages are large and duplicate patterns (filters, tables, drawers).
- **Simple auth model:** JWT in `localStorage`, role checks on the server (`ADMIN`, `MANAGER`, `SALES`). Tradeoff: no refresh tokens, no CSRF/session cookie model, no password reset flow.
- **Local file uploads:** images are stored on disk (`uploads` volume) and served by the API. Tradeoff: no object storage, CDN, image resizing, or virus scanning.
- **Dashboard aggregates computed on request:** dashboard endpoints query PostgreSQL directly. Tradeoff: simple and consistent, but some endpoints issue multiple queries and may not scale well with large datasets.
- **Known limitations / TODO:**
  - No automated tests (no `test` script in client or server).
  - No CI workflow.
  - No production deployment configuration beyond Dockerfiles/dev compose.
  - Settings/profile changes are mostly local to the browser (not persisted to API).
  - API pagination/filtering is basic and endpoint-specific.
  - No rate limiting or audit logging.

## Failure Handling

- **Server startup / DB not ready:** Docker starts the server after `db`, and the server command retries `npx prisma db push` until it succeeds. This handles slow initial DB startup.
- **API validation/conflict errors:** Zod validation errors return `400`; Prisma unique conflicts return `409`; missing records return `404` (or Prisma `P2025` mapped to `404`).
- **Unhandled API errors:** the central error handler logs the error and returns a `500` JSON error response.
- **Auth failures:** missing/invalid token returns `401`. The client clears local auth and redirects to `/login` on `401`.
- **Sale mutations:** create/update/delete sale operations that also change car status use Prisma transactions, so the sale and car status updates succeed or fail together.
- **Duplicate records:** uniqueness is enforced by the database (e.g. user email, car VIN, one sale per car, one purchase per car). Duplicate writes surface as conflict errors.
- **Crash/restart:** Docker services use `restart: unless-stopped`. PostgreSQL data is persisted in the `pgdata` volume; uploads persist in the `uploads` volume.
- **Network partition / DB unavailable at runtime:** requests that need the database fail with server errors; there is no retry queue or circuit breaker. TODO: define client-side retry/backoff policy for transient failures.

## Benchmarks

No performance benchmarks have been measured yet.

| Scenario | Method | Hardware | Result |
|---|---|---|---|
| API latency (p50/p95) | TODO (e.g. k6/autocannon against `/api/dashboard/summary`) | TODO | TODO |
| Dashboard load time | TODO (browser Lighthouse/Performance trace) | TODO | TODO |
| Sales create throughput | TODO | TODO | TODO |

## Getting Started

### Prerequisites

- Docker with Docker Compose (`docker compose`)

### Run

```bash
git clone <your-repo-url> dealerdesk
cd dealerdesk
cp .env.example .env
docker compose up --build
```

Open:

- App: http://localhost:5173
- API: http://localhost:4000/api/health
- Adminer: http://localhost:8080

Demo login:

- Email: `admin@dealerdesk.local`
- Password: `admin123`

### Environment variables

Defined in `.env.example`:

```env
POSTGRES_USER=dealerdesk
POSTGRES_PASSWORD=dealerdesk_password
POSTGRES_DB=dealerdesk
DATABASE_URL="postgresql://dealerdesk:dealerdesk_password@db:5432/dealerdesk?schema=public"
JWT_SECRET=change_me_to_a_long_random_secret_at_least_32_chars
VITE_API_URL=http://localhost:4000/api
```

### Useful commands

```bash
# Stop containers
docker compose down

# Reset DB and uploads volumes (deletes local data)
docker compose down -v

# Rebuild client after dependency changes
docker compose up -d --build client

# View logs
docker compose logs server --tail=120
```

### Tests

```bash
# TODO: no automated tests are configured yet.
# Client: no `npm test` script
# Server: no `npm test` script
```

## Project Structure

```text
.
├── client/                 # React + Vite frontend
│   ├── src/api/            # API client and request helpers
│   ├── src/components/     # Shared UI and dashboard components
│   ├── src/context/        # Auth context
│   ├── src/layouts/        # App shell/layout
│   ├── src/lib/            # Formatting/utilities
│   ├── src/pages/          # Route-level pages
│   ├── src/stores/         # Small UI state store (Zustand)
│   └── Dockerfile          # Client container image
├── server/                 # Express API
│   ├── prisma/             # Prisma schema and seed script
│   ├── src/routes/         # REST route handlers
│   ├── src/middleware/     # Auth and error middleware
│   ├── src/lib/            # Prisma/auth helpers
│   └── Dockerfile          # Server container image
├── docker-compose.yml      # Local db/server/client/adminer orchestration
├── .env.example            # Environment variable template
└── README.md               # Project documentation
```

## Roadmap

- Add automated tests (API integration tests and UI smoke/E2E tests).
- Add CI checks for build/lint/test.
- Move runtime schema management to Prisma migrations for non-local environments.
- Persist settings/profile/dealership data in the backend.
- Add observability (structured logs, request metrics, health/readiness details).
- Add image optimization/thumbnails and safer upload handling.
- Improve table interactions (inline edit, bulk actions, saved views, virtualization for large datasets).
