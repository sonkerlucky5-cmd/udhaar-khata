# Udhaar Khata

Competition project

Mobile-first ledger for shopkeepers, built with Next.js/React/TypeScript and Supabase Auth/Postgres/RLS. The browser uses Supabase Auth and sends business requests to the Express API.

## Start here

Read the [Ponytail workflow](PONYTAIL.md), [progress log](PROGRESS.md), [architecture and diagrams](docs/ARCHITECTURE.md) and [acceptance criteria](docs/TASKS.md). The phase prompts are templates for individual tasks. The [starter guide](docs/legacy/README.md) is historical.

Use disposable data for development. The current API archives settled customers and uses immutable postings. Historical public tables have different deletion semantics. Never replay the bootstrap SQL over existing data.

- [x] [00 · Audit](phases/00-audit.md)
- [x] [01 · Foundation](phases/01-foundation.md)
- [x] [02 · Database](phases/02-database.md)
- [x] [03 · Auth](phases/03-auth.md)
- [x] [04 · Ledger](phases/04-ledger.md)
- [ ] [05 · Dashboard](phases/05-dashboard.md)
- [ ] [06 · Reminders](phases/06-reminders.md)
- [ ] [07 · Release](phases/07-release.md)
- [ ] [08 · Automation](phases/08-automation.md) (optional)

## Workspace

- `frontend/`: existing Next.js app on port 3000: customer CRUD/search/edit, credit/payment history, due dates, overdue dashboard, CSV, language preference, and WhatsApp click-to-chat.
- `backend/`: Express/TypeScript service on port 4000 with health routes, security middleware, validated configuration, and structured logging. See [access API](docs/API.md) and [Supabase setup](docs/SUPABASE-SETUP.md).
- `packages/contracts/`: shared schemas and types.
- `supabase/`: historical SQL source. The [current database](docs/DATABASE.md) uses backend/migrations. Run `npm run db:test` for isolated checks.

## Local setup

1. Install Node.js 22 LTS or newer supported LTS.
2. Copy `frontend/.env.example` to `frontend/.env.local`, then set Supabase URL and anon public key. Never use a service-role key in frontend.
3. Copy `backend/.env.example` to `backend/.env`.
4. Run `npm ci --offline=false`, then `npm run dev`. Frontend: `http://localhost:3000`; API health: `http://localhost:4000/api/v1/health/live`.
5. Use migrations 001 through 012 in a local development database. See [database setup](docs/DATABASE-SETUP.md) and [verification](docs/TESTING.md).

## Commands

`npm run dev`, `npm run dev:frontend`, `npm run dev:backend`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm run test`.

Amounts are stored as integer paise. WhatsApp reminders open a prefilled message for the shopkeeper to send manually; automatic sending is not implemented. Express handles shop access, [customers](docs/CUSTOMERS.md), [ledger](docs/LEDGER.md) and [dashboard metrics](docs/DASHBOARD-METRICS.md).

## Supabase setup

Enable the Email auth provider. For testing, email confirmation can be disabled in Supabase; otherwise confirm signup by email before logging in. The browser uses the project URL and anon public key only. Never put `service_role` in frontend configuration.

## Vercel deployment

Import the repository into Vercel and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in project environment variables. Add the deployed site URL to Supabase Auth URL Configuration. Keep the frontend deploy separate from the Express service until domain APIs and auth/database checks are complete. For production hosting, use provider-managed backend secrets and follow `docs/DEPLOYMENT.md`.

The recovery chart needs transactions to show bars. Automatic reminders require a separate approved WhatsApp Business integration and are outside this implementation.
