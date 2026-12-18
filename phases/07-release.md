# 07 · Release

Not started. Verify 375px/accessibility, builds/typecheck/tests, staging Supabase auth/RLS, deployment docs and monitoring. Production release requires separate authorization.

## Copy into coding chat

~~~text
Read AGENTS.md, docs/ARCHITECTURE.md and phases/07-release.md. Execute Phase 7. Run lint/typecheck/build, integration and browser tests. Report exact results and blockers; prepare staging instructions, do not deploy without permission. Follow the checklist below. Report evidence and stop after this phase.
~~~

## Checklist

- [ ] Integration/E2E
- [ ] staging deployment guide
- [ ] backup/restore

Rehearse restore on a disposable database. Compare counts and balances. Document rollback triggers.

## Acceptance

Full workflow and cross-tenant tests; no secrets; actual results recorded

Report PASS, FAIL or BLOCKED with evidence. Identify unrun checks.

[Roadmap](../docs/TASKS.md) | [Evidence log](../PROGRESS.md)
