# 00 · Audit

Inspect AGENTS, README, PONYTAIL, architecture, source, manifests, SQL, and env examples. Inventory features and gaps without implementation; report findings and sequence before coding. Original audit found missing PONYTAIL and phase checklist and a broken/offline dependency install. No production or database changes.

**Gate:** findings precede implementation.

## Copy into coding chat

~~~text
Read AGENTS.md, docs/ARCHITECTURE.md and phases/00-audit.md. Execute Phase 0 only. Inspect all files and identify mismatches; propose exact file changes and migration risks. Do not edit. Follow the checklist below. Report evidence and stop after this phase.
~~~

## Review checklist for future reruns

See [recorded results](../PROGRESS.md) for the original review.

- [ ] Inspect ZIP/repo
- [ ] inventory direct Supabase calls
- [ ] schema
- [ ] dependencies and risks

Map Shell and page queries to API routes. Flag cascade deletes, parseFloat and existing advances. Report in chat only.

## Acceptance

Written migration plan; no edits

Report PASS, FAIL or BLOCKED with evidence. Identify unrun checks.

[Roadmap](../docs/TASKS.md) | [Evidence log](../PROGRESS.md)
