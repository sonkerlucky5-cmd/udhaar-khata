# PONYTAIL development principles

Udhaar Khata is a small, reliable shop ledger. Keep the path from UI to API to database easy to trace.

1. Prefer clear code; abstract only for real reuse or enforced invariants.
2. Keep request/response schemas in `packages/contracts`; avoid duplicated domain rules.
3. Verify JWT identity on the server and retain PostgreSQL RLS as the data boundary.
4. Preserve customer CRUD/search, ledger entries, due dates, dashboard, CSV, language toggle, and manual WhatsApp reminders during migration.
5. Store exact integer paise, never floating-point currency.
6. Validate inputs and environment at boundaries; return stable errors without leaking secrets.
7. Use structured logs and honest liveness/readiness checks; redact credentials.
8. Use versioned migrations and repeatable workspace commands.
9. Do not simulate integrations. Report missing DB/provider configuration honestly.
10. Ship in order: audit, foundation, database, auth, ledger, dashboard, reminders, release, optional automation.

## Migration boundary
Supabase Auth supplies browser sessions. Verified Express routes serve shop, customer, ledger and dashboard data through the restricted pool. Preserve the historical public schema for reviewed migrations and reconciliation.

## Using the phase files

Open the workspace root. Select one phase from the [README](README.md). Copy its prompt into your coding assistant or attach the relevant files if it cannot read the workspace. Review the diff and evidence before checking off a phase. Record read-only audit results separately. Phase 08 is optional and requires explicit selection.

## Resume prompt

Read README.md, PROGRESS.md, AGENTS.md and docs/ARCHITECTURE.md. Inspect the diff and first unfinished phase. Continue only its incomplete steps. Do not replay migrations blindly. Wait for explicit selection of Phase 08.

## Fix prompt

Stay in the current phase. Reproduce the first failure, isolate the cause, make the smallest relevant fix and rerun related checks. Report results and remaining blockers. Do not weaken assertions.
