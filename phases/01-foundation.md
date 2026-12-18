# 01 · Foundation

Create npm workspaces, preserve Next/Supabase flows, establish Express TypeScript service, shared contracts, validated env, security middleware, structured logging, health routes, env examples, and root commands. Repair lock/install without forced upgrades. Run build, lint, typecheck, tests, and health checks. Database connectivity is explicitly deferred to Phase 02.

**Gate:** clean install and relevant checks pass; health live returns 200; readiness honestly reports unconfigured DB. No database schema/pool work in this phase.

## Copy into coding chat

~~~text
Read AGENTS.md, docs/ARCHITECTURE.md and phases/01-foundation.md. Execute Phase 1 only. Preserve legacy code until replacement is verified. Add runnable workspace scripts and env examples. Run build and report results. Follow the checklist below. Report evidence and stop after this phase.
~~~

## Review checklist for future reruns

See [recorded results](../PROGRESS.md) for the original review.

- [ ] npm workspaces
- [ ] frontend/backend skeleton
- [ ] shared contracts
- [ ] env validation
- [ ] health endpoints

Preserve existing pages when moving into frontend. Verify clean npm ci and ports 3000 and 4000.

## Acceptance

Both apps build; readiness distinguishes DB failure

Report PASS, FAIL or BLOCKED with evidence. Identify unrun checks.

[Roadmap](../docs/TASKS.md) | [Evidence log](../PROGRESS.md)
