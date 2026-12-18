# Codex implementation roadmap
Run one phase at a time. Each phase requires review and evidence before proceeding.

| Phase | Work | Acceptance gate |
|---|---|---|
| 0 | Inspect ZIP/repo, inventory direct Supabase calls, schema, dependencies and risks | Written migration plan; no edits |
| 1 | npm workspaces, frontend/backend skeleton, shared contracts, env validation, health endpoints | Both apps build; readiness distinguishes DB failure |
| 2 | Versioned schema, restricted DB role, RLS, migration/backfill | Two-tenant isolation, no cross-shop FK, balance reconciliation |
| 3 | Auth, onboarding, membership, RBAC, route protection | Expired/invalid JWT rejected, staff cannot perform owner actions |
| 4 | Customer CRUD/archive and ledger services | Concurrent writes, duplicate keys, partial payments, reversals, archive rules tested |
| 5 | Responsive dashboard, customer detail, real charts, Hindi/English | 375/390/768/1440px, keyboard navigation, empty/error states |
| 6 | Manual WhatsApp and CSV reports | Encoded link, no false sent status, safe CSV, missing phone handling |
| 7 | Integration/E2E, staging deployment guide, backup/restore | Full workflow and cross-tenant tests; no secrets; actual results recorded |
| 8 | Optional Redis/BullMQ, approved WhatsApp templates/webhooks | Consent, deduplication, retries, opt-out, signed webhook; sandbox only |

## Optional prompts for the selected phase
1. Read AGENTS.md and docs/ARCHITECTURE.md. Execute Phase 0 only. Inspect all files and identify mismatches; propose exact file changes and migration risks. Do not edit.
2. Execute Phase 1 only. Preserve legacy code until replacement is verified. Add runnable workspace scripts and env examples. Run build and report results.
3. Execute Phase 2 only on a local/dev database. Add migrations, restricted role and tenant policies; test cross-tenant access and reconcile migrated balances. Do not touch production.
4. Execute Phase 3. Implement verified Supabase JWT, onboarding, membership and owner/staff authorization. Test missing, expired and forged tokens and cross-shop requests.
5. Execute Phase 4. Implement customer and ledger API with exact paise, atomic FIFO allocation, idempotency, reversal and audit. Test concurrent payments and rollback.
6. Execute Phase 5. Build dashboard and customer UI against actual API. Reuse palette, implement responsive layouts, Hindi/English, loading/empty/error states. No fake data.
7. Execute Phase 6. Implement manual WhatsApp click-to-chat and CSV export; never mark a link as sent. Test URL encoding and CSV injection.
8. Execute Phase 7. Run lint/typecheck/build, integration and browser tests. Report exact results and blockers; prepare staging instructions, do not deploy without permission.
9. Execute Phase 8 only if explicitly approved. Use provider sandbox and test recipients, consent, templates, retry and webhook validation. No real sends.

## Critical test matrix
Tenant A cannot read/write B by guessing IDs; staff cannot reverse or export; direct Supabase REST business access denied; same idempotency key creates one entry; different payload same key returns 409; two concurrent payments cannot overpay; partial payment reduces correct overdue credit; reversal restores correct balance; failed audit rolls back ledger; archived customer cannot receive new entries; bigint and decimal input exact; month boundary Asia/Kolkata; no phone means no reminder; manual link not sent; CSV formulas neutralized; invalid token rejected; UI errors visible. Record actual evidence per test.

## Workspace history

Phase 00.1 restored project documentation. See [progress](../PROGRESS.md) and the [original feature backlog](legacy/TASKS.md). The migration replaces destructive corrections with reversals and customer deletion with archiving.
