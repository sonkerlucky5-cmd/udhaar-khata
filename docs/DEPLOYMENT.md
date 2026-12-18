# Deployment

## Local
Copy `frontend/.env.example` to `frontend/.env.local` and `backend/.env.example` to `backend/.env`. Run `npm ci --offline=false` and `npm run dev`. Frontend uses port 3000 and API port 4000.

## Current readiness
Frontend ledger operations still use Supabase directly. Backend has health routes only. Do not deploy it as a ledger service until database/auth integration and checks are complete. Do not apply SQL to production as local setup.

## Release sequence
Build/typecheck, tests, reviewed staging migrations, auth/RLS isolation checks, health checks, mobile smoke tests, then a separately approved production release. Set secrets in the deployment provider, never commit env files. Configure Supabase Auth redirect URLs for the deployed frontend.

See the [planned deployment design](ARCHITECTURE.md#setup-and-migration) and [acceptance criteria](TASKS.md) for future phases.
