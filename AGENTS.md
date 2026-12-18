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
