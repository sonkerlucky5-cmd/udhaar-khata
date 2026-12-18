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
Express currently serves health routes only. Next.js still uses Supabase Auth and data queries. Do not remove those until JWT verification, equivalent API routes, RLS-aware queries, and parity checks are complete.
