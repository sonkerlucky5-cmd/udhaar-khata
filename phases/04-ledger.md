# 04 · Ledger

Not started. Add Zod-validated customer CRUD/search and credit/payment/due-date/history API with tenant ownership checks and integer-paise invariants. Migrate UI only after equivalent behavior and isolation tests.

## Copy into coding chat

~~~text
Read AGENTS.md, docs/ARCHITECTURE.md and phases/04-ledger.md. Execute Phase 4. Implement customer and ledger API with exact paise, atomic FIFO allocation, idempotency, reversal and audit. Test concurrent payments and rollback. Follow the checklist below. Report evidence and stop after this phase.
~~~

## Checklist

- [ ] Customer CRUD/archive and ledger services

Post ₹150.50 credit and ₹50 payment. Replay the payment key. Expect ₹100.50 due. Reverse once and expect ₹150.50.

## Acceptance

Concurrent writes, duplicate keys, partial payments, reversals, archive rules tested

Report PASS, FAIL or BLOCKED with evidence. Identify unrun checks.

[Roadmap](../docs/TASKS.md) | [Evidence log](../PROGRESS.md)
