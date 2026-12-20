# Architecture

## Current topology

Next.js uses Supabase Auth. Express verifies bearer JWTs, active membership and roles before scoped PostgreSQL access. See [authentication](AUTHENTICATION.md), [authorization](AUTHORIZATION.md), [API](API.md) and [setup](SUPABASE-SETUP.md). Owner and staff screens use the same scoped Express API. See [customers](CUSTOMERS.md), [ledger](LEDGER.md), [allocation](PAYMENT-ALLOCATION.md), [metrics](DASHBOARD-METRICS.md) and [tests](TESTING.md).

## Workspace map

| Path | Responsibility |
|---|---|
| `frontend/app` | App Router pages and CSS |
| `frontend/components` | Shell/navigation and UI |
| `frontend/lib/supabase.ts` | Existing anon-key browser client |
| `backend/src/app.ts` | Express middleware, health and access routes |
| `backend/src/config` | Validated server environment |
| `backend/src/db` | Pool, scoped transactions, migration runner and isolated tests |
| `backend/src/middleware` | Scoped transactions, owner checks, errors and cursor helpers |
| `backend/src/modules` | Authentication, customer, ledger and dashboard routes and services |
| `packages/contracts` | Shared schemas/types |
| `supabase` | Historical SQL used by upgrade tests |

## Legacy data model and behavior
`shops(id = auth.users.id)`, `customers(id, shop_id, name, phone)`, `transactions(id, shop_id, customer_id, type, amount_paise, note, due_date, created_at)`, and `customer_balances` derived view. Money is integer paise. RLS is intended to isolate each shop; transaction policy requires review in Phase 02.

Current workflows include customer create/edit/search/archive, credit/payment entries, due dates/overdue dashboard, recovery chart, CSV, persisted Hindi/English preference, manual WhatsApp click-to-chat.

# Target architecture after migration

The following design mixes current and planned work. Phase 04 uses snapshot reads, customer row locks and a single posting transaction with trigger-based allocation and audit. The browser fetches balances after commit. The dashboard refreshes on navigation, focus and a visible 30-second timer. Use [deployment guidance](DEPLOYMENT.md) for current settings. Express currently reads FRONTEND_ORIGIN. See API.md for implemented routes. Revoke legacy grants after verified API cutover.

## Product scope
Indian small shops: owner signup, shop onboarding, staff invitations, customer search/edit/archive, credit and payment entries, immutable history, outstanding and overdue balances, manual WhatsApp reminders, CSV statements, English interface and responsive dashboard. Future extensions (automation in Phase 08): consent-based automated WhatsApp, scheduled jobs, billing and multi-shop reporting. No payment gateway in MVP; recorded payments are not bank confirmations.

## System graph
```mermaid
flowchart TD
 U[Owner or staff] --> F[Next.js frontend]
 F -->|Sign in and refresh| A[Supabase Auth]
 F -->|HTTPS bearer JWT| E[Express API]
 E --> M[JWT verification and shop membership]
 M --> S[Domain services]
 S -->|Scoped transaction| D[(Supabase PostgreSQL)]
 F --> W[Manual WhatsApp link]
 S -. Phase 08 .-> Q[Redis BullMQ worker]
 Q --> B[WhatsApp Business API]
 B -->|Signed webhook| E
```

## Repository
```text
udhaar-khata/
  AGENTS.md
  docs/ARCHITECTURE.md
  docs/TASKS.md
  frontend/
    app/(auth)/login/page.tsx
    app/(app)/dashboard/page.tsx
    app/(app)/customers/[id]/page.tsx
    app/(app)/reminders/page.tsx
    app/(app)/reports/page.tsx
    app/(app)/settings/page.tsx
    components/{ui,layout,ledger,charts}/
    lib/{api,auth,money,i18n}.ts
    app/globals.css
  backend/
    src/{app,server,config}.ts
    src/middleware/{auth,tenant,errors,validate,rate-limit}.ts
    src/modules/{shops,members,customers,ledger,reports,reminders,audit}/
    src/db/{pool,transaction}.ts
    migrations/
    tests/{unit,integration}/
  packages/contracts/
  e2e/
  .env.example
  README.md
```
Routers translate HTTP. Domain services enforce business rules and use parameterized SQL on the scoped connection. Shared contracts define DTOs, not database credentials. Use npm workspaces and one lockfile.

## Authentication and isolation
Supabase Auth handles password, email confirmation and reset. Frontend uses public URL/key only and obtains access token; Express verifies signature using project JWKS (or Supabase getUser for legacy symmetric signing), issuer, expiry and audience. Never trust decoded JWT without verification. Shop ID is a route parameter, not an authority: verify active membership for every request. Owner manages staff; staff records entries and reads customers; only owner reverses entries or exports bulk data. Use a dedicated non-owner, non-BYPASSRLS PostgreSQL role; revoke direct anon/authenticated access to business tables. Enable and force RLS on business tables; transaction-local verified user/shop context via set_config(..., true) on the same pooled connection, policies check membership; no session-level context leakage. Membership lookup policy must avoid recursive RLS (review narrowly scoped helper with fixed search_path if needed). Do not use postgres or service_role for runtime business queries. Test two tenants and direct REST denial. Auth signup and shop creation are separate: idempotent onboarding transaction creates shop and owner membership. Remove old auto-shop trigger only in a reviewed migration after backfill.

## Database model
```mermaid
erDiagram
 SHOPS ||--o{ SHOP_MEMBERS : has
 SHOPS ||--o{ CUSTOMERS : owns
 CUSTOMERS ||--o{ LEDGER_ENTRIES : records
 LEDGER_ENTRIES ||--o{ PAYMENT_ALLOCATIONS : credit_or_payment
 CUSTOMERS ||--o{ REMINDERS : receives
 SHOPS ||--o{ AUDIT_LOGS : records
```
- shops: id UUID PK independent of auth user, name, phone, timezone default Asia/Kolkata, created_at.
- shop_members: shop_id, user_id references auth.users, role OWNER/STAFF, status; composite PK. Prevent removal of last owner.
- customers: id, shop_id, name, phone normalized to +91 when supplied, archived_at, created_at, updated_at; unique(shop_id,id). Archive rather than cascade delete.
- ledger_entries: id, shop_id, customer_id, type CREDIT/PAYMENT/REVERSAL, amount_paise bigint positive, due_date nullable for credit, note, occurred_at, created_at, created_by, reverses_entry_id nullable, idempotency_key. Composite FK(shop_id,customer_id); unique(shop_id,id), unique(shop_id,idempotency_key), unique reversal target; reversal has opposite signed effect of original. No update/delete of posted entries. Enforce same customer/shop on reversal and disallow reversing reversals.
- payment_allocations: shop_id, customer_id, payment_id, credit_id, amount_paise positive; composite foreign keys scoped to shop/customer; FIFO allocation by due date (null last), occurred_at and ID. Recompute effective allocations after reversals within same transaction, retaining audit evidence. Do not allow payment above outstanding in MVP; reject credit reversal if it would leave unapplied payments until those payments are reversed. Lock customer row before ledger writes; enforce all allocation invariants in service and DB constraints where possible.
- reminders: id, shop_id, customer_id, channel, status LINK_CREATED/QUEUED/SENT/DELIVERED/FAILED, created_by, provider_message_id, timestamps. Manual link creation never means sent.
- audit_logs: id, shop_id, actor_id, action, entity_id, redacted metadata, created_at; append-only.
- customer_balances: security-invoker view, sum signed ledger amounts; overdue = remaining unpaid credit allocations with due_date before shop-local today. Never infer overdue solely from net balance. Index shop/customer/time, active membership, due dates, reminders status. Use integer paise and decimal-string JSON for bigint; parse decimal rupee input exactly (no floating-point arithmetic). Display INR with Indian grouping.

## API contract
Base /api/v1; Authorization Bearer; shop routes /shops/:shopId. Response {data} or {error:{code,message,requestId}}. 400 validation, 401 unauthenticated, 403 forbidden, 404 missing/scoped resource, 409 conflict, 429 throttled. Cursor pagination with stable time/id order.
| Method | Path (relative to shop unless noted) | Purpose |
|---|---|---|
| POST | /shops (global) | onboarding |
| GET | /shops (global) | memberships |
| GET | /dashboard | totals, overdue, six-month trend |
| GET/POST | /customers | list/search/create |
| GET/PATCH | /customers/:id | detail/edit |
| POST | /customers/:id/archive | archive only if zero balance |
| GET/POST | /customers/:id/ledger | history/post entry |
| POST | /ledger/:id/reverse | owner correction |
| POST | /customers/:id/reminders | create manual link |
| GET | /reports/statement.csv | owner export |
| GET/POST | /members | owner list/invite |
| GET | /health/live (global) | process health |
| GET | /health/ready (global) | DB readiness |
POST ledger accepts type, amountPaise string, dueDate, note, occurredAt; Idempotency-Key header required. Same key and same payload returns original result; different payload returns 409. Dashboard returns outstandingPaise, overduePaise, monthlyCreditPaise, monthlyPaymentPaise and six-month series; all use shop timezone and effective reversal rules. CSV escape quotes and formula-leading cells. No real phone data in logs.

## Request sequence
```mermaid
sequenceDiagram
 participant F as Frontend
 participant E as Express
 participant D as PostgreSQL
 F->>E: POST ledger + JWT + idempotency key
 E->>E: Verify JWT, validate body
 E->>D: BEGIN, set local identity, check membership
 E->>D: Lock key, check replay, lock customer and check balance
 E->>D: Insert entry, allocate payment, audit
 E->>D: COMMIT
 E-->>F: 201 immutable receipt
 F->>F: Refresh balances and history
```

## Dashboard design
Historical starter gradients for reference only (preserve the active green palette in frontend/app/globals.css): brand #CE9FFC to #7367F0; due #FEB692 to #EA5455; paid #81FBB8 to #28C76F; info #ABDCFF to #0396FF. Proposed neutral canvas #F8F9FC, ink #182033, border #E5E7EB; dark text on gradients, check WCAG AA. Use one primary gradient card, white secondary cards, semantic text/icons not color alone. Desktop sidebar: Overview, Customers, Reminders, Reports, Settings. Topbar shop selector, language, profile. KPI row outstanding, overdue, monthly received, monthly credit. Six-month credit/payment chart and overdue table with amount, due date, reminder action. Mobile 375px: bottom navigation, stacked KPIs, card list, sticky add-entry action; no horizontal overflow. Loading skeletons, empty onboarding, retry, confirmation and success states. Real data only; sample design fixtures clearly labeled and never shipped to production.

## Security and operations
HTTPS, exact CORS origin allowlist, Helmet, bounded JSON bodies, per-user/IP rate limits, request IDs, redacted structured logs, least privilege, secrets only in backend env. Do not log JWT or customer phones. Manual reminder uses validated E.164 number and URL-encoded text, explicit user action; consent and opt-out for automated messages, approved templates when required, signed webhook, deduplication, retry/backoff and dead-letter queue. No automatic sending in MVP. Backups and restore drill before launch; monitor API latency/error rate, database connections and queue failures. Define retention and access/deletion policy with owner; no legal compliance claim without review.

## Setup and migration
Install current supported Node LTS, npm, Git. Create separate local/dev and production Supabase projects. Frontend env NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_API_BASE_URL; backend env DATABASE_URL (restricted role), SUPABASE_URL, SUPABASE_ANON_KEY, CORS_ORIGIN, PORT. No secrets in Git. Add scripts npm run dev/build/lint/typecheck/test/db:migrate and test:e2e. Suggested local ports 3000 and 4000. Use email confirmation in production. Before migration backup existing database, inventory row counts, detect cross-shop references, backfill owner memberships using existing shop IDs, migrate credit/payment rows preserving IDs and timestamps, reconcile balances per shop, switch frontend reads/writes to API, then revoke direct business table grants. Keep legacy tables until verified; no destructive migration without approval. Fresh projects use new schema directly. Deploy frontend Vercel, backend Render, database Supabase; apply migrations as separate controlled release step, configure TLS and auth redirect URLs, smoke-test staging before production.

## Phase 04 implementation

`frontend/lib/ledger.ts` calls the authenticated client. Shop selection is a preference. The Express access router verifies bearer tokens before the scoped domain routers. Read-only GET handlers share one repeatable-read snapshot per request. A posting locks the request key, returns a matching immutable receipt or locks the customer before a new balance query. The restricted connection retains the verified transaction-local actor and shop through the allocation and audit triggers. Errors roll back before the connection returns to the pool.

The account pages retain Supabase Auth. Customer, ledger and dashboard screens use the Express endpoints in [API.md](API.md). The historical public schema requires a separate reconciliation and grant review before hosted cutover. The owner downloads individual statements from paginated JSON. Manual WhatsApp reminders only open a prefilled link. Automation and the Phase 05 visual redesign are outside this implementation.
