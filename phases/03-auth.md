# 03 · Auth

Not started. Verify Supabase JWT signature, issuer, audience and expiry in Express. Derive shop ID from verified identity. Keep current frontend auth until API parity tests pass.

## Copy into coding chat

~~~text
Read AGENTS.md, docs/ARCHITECTURE.md and phases/03-auth.md. Execute Phase 3. Implement verified Supabase JWT, onboarding, membership and owner/staff authorization. Test missing, expired and forged tokens and cross-shop requests. Follow the checklist below. Report evidence and stop after this phase.
~~~

## Checklist

- [ ] Auth
- [ ] onboarding
- [ ] membership
- [ ] RBAC
- [ ] route protection

Test simultaneous onboarding and immediate staff revocation. Replace Shell shop query.

## Acceptance

Expired/invalid JWT rejected, staff cannot perform owner actions

Report PASS, FAIL or BLOCKED with evidence. Identify unrun checks.

[Roadmap](../docs/TASKS.md) | [Evidence log](../PROGRESS.md)
