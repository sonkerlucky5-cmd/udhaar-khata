# API

Express listens on `PORT` (default 4000). Current routes:

- `GET /api/v1/health/live` — process liveness.
- `GET /api/v1/health/ready` — process status and database status (`not-configured` until Phase 02).

The service applies Helmet, explicit `FRONTEND_ORIGIN` CORS, JSON size limits, API rate limiting, structured request logs, authorization/cookie redaction, and centralized error responses `{ error: { code, message } }`.

Auth, shops, customers, ledger, dashboard, reminders, reports, and audit modules are reserved but not implemented. Next currently accesses Supabase directly. Future API routes must verify Supabase JWTs, derive shop identity from verified claims, validate inputs with Zod, and retain RLS.

See the [planned api design](ARCHITECTURE.md#api-contract) and [acceptance criteria](TASKS.md) for future phases.
