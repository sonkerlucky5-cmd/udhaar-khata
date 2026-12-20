# Roles

| Capability | OWNER | STAFF | Enforcement |
|---|---|---|---|
| Read selected shop | Yes | Yes | Active membership |
| Rename, list members, invite, revoke, change roles | Yes | No | Express and SQL |
| Remove last owner | No | No | Serialized SQL check |
| Customers, history, credits, payments | Yes | Yes | Scoped API, database policies and triggers |
| Archive settled customer, reverse, audit, settings | Yes | No | Database policies and triggers |
| Customer statement and CSV | Yes | No | Owner-only statement endpoint and download control |
| Manual reminder | Yes | Yes | User opens the prefilled WhatsApp link |

Owners alone manage credit limits and restore archived customers. Staff can view summaries, history and warnings. Both roles share the selected shop through Express. Restrict direct public access after verified cutover. Never derive a role from browser preferences.
