# 08 · Automation

Optional; not started. Define use case, consent, provider, secrets, retries, idempotency, audit and cost controls before scheduling reminders/reports. Do not fake provider functionality.

## Copy into coding chat

~~~text
Read AGENTS.md, docs/ARCHITECTURE.md and phases/08-automation.md. Execute Phase 8 only if explicitly approved. Use provider sandbox and test recipients, consent, templates, retry and webhook validation. No real sends. Follow the checklist below. Report evidence and stop after this phase.
~~~

## Checklist

- [ ] Optional Redis/BullMQ
- [ ] approved WhatsApp templates/webhooks

Optional only. Recheck consent and outstanding amount before dispatch. Test duplicate callbacks and cancellation after settlement.

## Acceptance

Consent, deduplication, retries, opt-out, signed webhook; sandbox only

Report PASS, FAIL or BLOCKED with evidence. Identify unrun checks.

[Roadmap](../docs/TASKS.md) | [Evidence log](../PROGRESS.md)
