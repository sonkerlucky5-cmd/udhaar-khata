# Database

Supabase PostgreSQL is the intended database and Supabase Auth the identity provider. Existing SQL is in `supabase/schema.sql`; it contains `shops`, `customers`, `transactions`, RLS policies, signup trigger, balance view, and the appended due-date migration.

## Safety and Phase 02 scope
The Express foundation does not connect to a database yet. Do not execute SQL against production. Phase 02 must create ordered/versioned migrations from the current schema without destructive changes, review the transaction RLS policy, add server-only pooled DB configuration, and validate against disposable local/staging data.

## Invariants
- Money is integer paise (`bigint`).
- Transaction type is `credit` or `payment`, amount positive.
- Customer and transaction ownership are shop-scoped; RLS is authoritative.
- Due date is nullable. Overdue math must offset payments against oldest dated credits and respect outstanding balance.
- `customer_balances` derives the balance; do not persist a duplicate balance.
- Never send DB credentials/service-role keys to the browser.

See the [planned database design](ARCHITECTURE.md#database-model) and [acceptance criteria](TASKS.md) for future phases.
