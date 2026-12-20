# 02 · Database

Verified on isolated PostgreSQL. See [results](../PROGRESS.md). Add ordered, versioned migrations without destructive changes; review indexes, constraints and RLS; add server-only PostgreSQL pool and readiness probe. Test on disposable DB and prove tenant isolation. Never modify production.

## Copy into coding chat

~~~text
Read AGENTS.md, docs/ARCHITECTURE.md and phases/02-database.md. Execute Phase 2 only on a local/dev database. Add migrations, restricted role and tenant policies; test cross-tenant access and reconcile migrated balances. Do not touch production. Follow the checklist below. Report evidence and stop after this phase.
~~~

## Checklist

- [x] Versioned schema
- [x] restricted DB role
- [x] RLS
- [x] migration/backfill

Separate fresh install and upgrade paths. Reconcile per-customer balances. Flag advances for review. Test pooled connection reuse across shops.

## Acceptance

Two-tenant isolation, no cross-shop FK, balance reconciliation

Report PASS, FAIL or BLOCKED with evidence. Identify unrun checks.

[Roadmap](../docs/TASKS.md) | [Evidence log](../PROGRESS.md)
