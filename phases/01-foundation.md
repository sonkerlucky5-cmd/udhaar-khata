# Phase 01 — Foundation

Create npm workspaces, preserve Next/Supabase flows, establish Express TypeScript service, shared contracts, validated env, security middleware, structured logging, health routes, env examples, and root commands. Repair lock/install without forced upgrades. Run build, lint, typecheck, tests, and health checks. Database connectivity is explicitly deferred to Phase 02.

**Gate:** clean install and relevant checks pass; health live returns 200; readiness honestly reports unconfigured DB. No database schema/pool work in this phase.
