# Project progress

## Current phase
Phase 03 implemented and verified locally. Hosted Supabase verification remains open. Phase 04 has not started.

## Phase 03 verification

- Added migration 011_access.sql, scoped membership management, jose JWT verification, local invitation handoff, frontend account pages, API client and role-aware navigation. Migrations 001-010 remain unchanged.
- npm run build, npm run lint and npm run typecheck passed. Next lint prints a deprecation notice.
- npm run db:test passed on disposable PostgreSQL 17. Local JWKS with synthetic identities passed 38 HTTP checks plus audit verification and the existing Phase 02 regression suite. Catalog totals are 12 tables, 30 indexes, 22 foreign keys, 15 policies, four views and 11 migrations.
- npm run test passed both health checks. npm run test:auth -w frontend passed 14 signed-out Chrome checks at 375px. No final failures.
- Hosted email confirmation, recovery, refresh and signed-in browser journeys are unverified. See [setup](docs/SUPABASE-SETUP.md). Legacy ledger screens are limited to matching original owners. Next review hosted identity and legacy grants before ledger cutover.
- No production access or external sends. For rollback keep legacy data intact, revert app changes and restore a disposable backup for investigation. Never edit applied migrations.

## Phase 02 verification, 2026-12-18

PASS on isolated PostgreSQL 17 with a minimal auth fixture. Phase 03 has not started.

- Added backend/migrations, backend/legacy.sql, backend/src/db, pg, driver types and embedded-postgres test tooling. Updated environment, server shutdown, readiness, workspace scripts, Windows npm launcher and [database docs](docs/DATABASE.md).
- npm run db:test passed fresh installation, repeat execution, checksum rejection, status, legacy snapshot reconciliation and advance rejection. Catalog totals were 12 tables, 29 indexes including constraint indexes, 22 foreign keys, 15 policies, four views and ten migrations.
- Restricted login readiness returned 200. Verified tenant isolation, revoked membership, staff reversal denial, invalid references, negative amounts, duplicate keys and reversals, immutable history, archive guard, rollback and pool reuse. Credit 1000000 less payments 300000 and 200000 yielded 500000 paise. Reversing 200000 restored 700000. One of two competing full payments succeeded.
- npm run build, npm run lint and npm run test passed. npm run typecheck passed separately after the concurrent Next build briefly removed generated type files.
- No hosted database, actual Supabase sign-in, production data or backup restore drill tested. No legacy cutover. See [rollback](docs/MIGRATIONS.md). Phase 03 must verify identity before using the transaction helper.

## Phase 01 history
- Moved the original Next.js application to `frontend/`, preserving all existing Supabase browser integrations and user-facing ledger features.
- Added npm workspaces (`frontend`, `backend`, `packages/contracts`) and regenerated the lockfile without forced upgrades.
- Added Tailwind/PostCSS, shadcn component configuration and a reusable Button primitive; Lucide React and Recharts are available dependencies. Current CSS palette and custom chart remain intact.
- Added Express TypeScript health service with Zod env validation, Helmet, allowlisted CORS, JSON size limits, rate limiting, Pino structured logs/redaction and centralized errors.
- Added `/api/v1/health/live` and `/api/v1/health/ready`. Live returns 200; ready returns 503 while DB is not configured.
- Added root scripts, frontend/backend env examples, shared response schema, docs, and phase plans 00–08.

## Verified
- `npm config get offline` returned `true` in inherited environment. Install commands explicitly overrode it and removed the invalid proxy variables.
- `npm ci --offline=false --no-audit --no-fund` passed after lockfile regeneration; 514 packages installed.
- `npm run build` passed: Next production build plus backend TypeScript build.
- `npm run typecheck` passed for frontend, backend, and contracts.
- `npm run lint` passed without warnings/errors from ESLint. Next prints a `next lint` deprecation notice.
- `npm run test` passed: live endpoint 200, readiness endpoint 503 and `database: not-configured`.
- Frontend and backend use local ports 3000 and 4000 respectively.

## Historical Phase 01 limitations
- Phase 02 database work is not started: no versioned migration extraction, PostgreSQL connection pool, RLS policy review, or database connectivity test was performed.
- Supabase credentials were not provided, so real auth and two-tenant isolation cannot be tested.
- Express domain API replacements are not implemented. Browser Supabase integrations intentionally remain active.
- No production DB was accessed or modified; nothing was committed, pushed, or deployed.

## Documentation integration

Merged Udhaar-Khata-Ponytail.zip into the workspace guides, architecture, task matrix and nine phase prompts. Historical documents live in [legacy](docs/legacy/README.md). Phase 01 results above are historical. Phase 02 remains pending. No runtime or schema changes.

## Review template

- Phase and date
- Status (PASS, FAIL or BLOCKED)
- Changed files
- Commands, results and unrun checks
- Migration impact and rollback
- Blockers and next action
