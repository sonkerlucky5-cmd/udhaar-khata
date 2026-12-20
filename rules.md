# Project rules and structure

## Product language

- Use clear, correct English for all visible application copy and user-facing errors.
- English is the default language for new and existing browsers.
- Keep default application copy in clear English. Avoid mixing English with transliterated Hindi.
- Keep developer documentation in English unless an existing quoted source requires another language.
- Avoid mixing English and transliterated Hindi in the default interface.

## Source of truth

Before changing code, read `AGENTS.md`, `PONYTAIL.md`, `PROGRESS.md`, the relevant document below, and the selected `phases/NN-*.md` file. Treat `docs/legacy/` as historical reference. Compare the instructions with the actual implementation and tests. Keep phase progress and docs synchronized with verified work.

| Area | Primary guidance |
|---|---|
| Overall architecture and source layout | `docs/ARCHITECTURE.md` |
| Database, schema and migration lifecycle | `docs/DATABASE.md`, `docs/MIGRATIONS.md` |
| API contracts and routes | `docs/API.md`, `packages/contracts/src/` |
| Authentication and shop permissions | `docs/AUTHENTICATION.md`, `docs/AUTHORIZATION.md`, `docs/RBAC.md` |
| Customers | `docs/CUSTOMERS.md` |
| Ledger and correction rules | `docs/LEDGER.md`, `docs/PAYMENT-ALLOCATION.md` |
| Dashboard formulas and date boundaries | `docs/DASHBOARD-METRICS.md` |
| Environment, security and deployment | `docs/SECURITY.md`, `docs/DATABASE-SETUP.md`, `docs/DEPLOYMENT.md`, `docs/SUPABASE-SETUP.md` |
| Verification | `docs/TESTING.md` |
| Phase completion and next work | `PROGRESS.md`, `docs/TASKS.md`, `phases/` |

## Repository layout

```text
udhaar-khata/
├── frontend/                 # Next.js App Router, React and TypeScript UI
│   ├── app/                  # Routes, page composition and global CSS
│   ├── components/           # Shared shell and form components
│   ├── lib/                  # Authenticated API client, formatting and UI helpers
│   └── tests/                # Browser integration checks
├── backend/                  # Express API and PostgreSQL integration
│   ├── migrations/           # Ordered, checksum-verified SQL migrations
│   └── src/
│       ├── config/           # Validated server environment
│       ├── db/               # Pool, transactions, migration and integration tests
│       ├── middleware/       # Scoped access and HTTP helpers
│       └── modules/          # Auth, customers, ledger and dashboard
├── packages/contracts/       # Shared Zod schemas and API TypeScript types
├── docs/                     # Current architecture, API, domain and operations guides
├── phases/                   # Ordered implementation phases
├── scripts/                  # Root development and workspace helpers
├── rules.md                  # Project rules and this structure map
├── AGENTS.md                 # Agent execution and security invariants
├── PONYTAIL.md               # Maintainability principles and workflow
└── PROGRESS.md               # Verified implementation record
```

## Implementation rules

- Keep the request path understandable as UI → shared contract → authenticated Express route → scoped service and SQL → PostgreSQL RLS.
- Use Supabase Auth for browser identity. Send business-data requests through Express with the access token. Never put service-role credentials or database credentials in browser code.
- Keep tenant ownership and active membership checks on the server and in PostgreSQL. Treat a selected shop ID as a request, not proof of access.
- Represent money as integer paise in PostgreSQL `BIGINT` and decimal strings in API JSON. Parse and format without floating-point arithmetic.
- Keep posted ledger entries immutable. Use transactional reversals, deterministic allocation, idempotency, and audit logging.
- Add schema changes through the next versioned migration. Preserve applied migrations and historical information. Test only on isolated, synthetic databases.
- Use shared Zod contracts for boundary validation. Keep SQL parameterized and avoid duplicate business rules.
- Preserve the established design palette and responsive behavior unless the user asks for a redesign. Include loading, empty, validation, and error states.
- Do not invent integrations or claim a check passed without its actual result. Do not commit, push, deploy, or modify production data without explicit authorization.

## Local development commands

Run from this directory with Node.js 22 or newer supported LTS:

```powershell
npm run dev
npm run lint
npm run typecheck
npm run build
npm run test
npm run db:test
```

The root development command starts the frontend on port 3000 and backend on port 4000. For the test scope and environment setup, follow `docs/TESTING.md`, `docs/DATABASE-SETUP.md`, and `docs/SUPABASE-SETUP.md`.
