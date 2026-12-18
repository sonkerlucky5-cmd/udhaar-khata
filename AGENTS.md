# Agent guidance

Read `PONYTAIL.md`, `PROGRESS.md`, and the relevant phase file before working. Follow phase order. Never run SQL against production or deploy unless explicitly requested.

## Invariants
- Persist money only as integer `amount_paise`; format with `rupees()` and parse with `toPaise()`.
- Never expose Supabase service-role/database credentials to frontend. Browser uses anon key only.
- Enforce tenant isolation in PostgreSQL RLS, not only UI/API code.
- Keep existing Supabase features operational until equivalent authenticated Express paths are implemented and verified.
- Add schema changes as versioned migrations; do not drop existing tables.
- Preserve current colors unless a design request changes them.
- Avoid unnecessary dependencies and abstractions. Do not create fake production behavior.
- Keep user copy concise Hinglish with actionable errors and Hindi/English coverage.
- Use synthetic test data only.

## Validation
Use root workspace scripts and report results accurately. Check 375px behavior for visual work. Document checks blocked by missing credentials. Do not claim DB readiness without a real connection check.

## Working with the roadmap

Read [architecture](docs/ARCHITECTURE.md) and [tasks](docs/TASKS.md) alongside the selected phase. Treat docs/legacy as historical. Identify affected files and risks first. Explain new dependencies and keep contracts synchronized. Phase 00 is read-only.

For migrated flows, verify JWT and active membership before setting transaction-local RLS context on a restricted connection. Route business queries through Express. Use decimal strings for bigint paise, immutable postings, reversals, atomic allocations, idempotency and audit records. Keep existing browser flows until replacements pass parity checks.

Review keyboard focus, translations and loading, empty and error states. Report relevant lint, typecheck, tests, build and browser checks with skipped checks, blockers and rollback impact. Never infer permission to publish, change production data or send messages from a phase template.
