# Financial ledger

Use [the API](API.md) with an authenticated owner or staff member. The browser parses rupee text into integer paise. JSON money is a base-10 digit string. For example ₹150.50 becomes `"15050"`. Reject fractions of a paisa, JSON numbers, signs, leading zeroes, zero entries and values above 9223372036854775807 paise. Each stored entry and each customer's net balance must fit PostgreSQL BIGINT. Aggregate sums use exact PostgreSQL numeric and return strings.

### Credit

~~~mermaid
sequenceDiagram
  participant UI as Customer screen
  participant API as Express
  participant DB as PostgreSQL
  UI->>API: CREDIT with token and fresh key
  API->>DB: Verify scope and lock shop plus key
  alt Identical retry
    DB-->>API: Original receipt
  else New request
    API->>DB: Lock customer then read committed balance
    API->>DB: Check limits and append immutable credit
    DB->>DB: Rebuild allocations and write CREDIT_RECORDED
    DB-->>API: Commit
  end
  API-->>UI: 201 receipt
  UI->>API: Refresh profile, summary and history
~~~

~~~http
POST /api/v1/shops/{shopId}/customers/{customerId}/ledger
Authorization: Bearer <user-access-token>
Content-Type: application/json
Idempotency-Key: example-credit-0001

{"type":"CREDIT","amountPaise":"15050","dueDate":"2026-12-20","note":"Groceries"}
~~~

Example response excerpt

~~~json
{"data":{"id":"84ea158d-ff2b-466f-a935-441384db7dbc","type":"CREDIT","amountPaise":"15050","dueDate":"2026-12-20","limitWarning":false,"reversesEntryId":null}}
~~~

The immutable receipt also contains the shop, customer, actor, note and timestamps. Only credit accepts a due date. Use a past or present ISO timestamp with offset for optional `occurredAt`. Server time is the default. Read current balances separately. A retry after a reversal returns the original receipt.

Create an independent key per posting and keep it for network retries. The first character is alphanumeric, underscore or hyphen. Use 8–128 ASCII characters from letters, numbers, period, colon, underscore and hyphen. The unique shop key serializes before the customer row lock. SHA-256 covers the actor, route target and validated fields in schema order. Changed input on a previously successful key returns 409 `IDEMPOTENCY_CONFLICT`. Failed writes roll back. The UI retains an in-flight retry key in memory. Check history after a reload if the outcome is uncertain.

### Reversals

~~~mermaid
flowchart TD
  A[Owner selects original entry] --> B[Verify JWT, active owner and reason]
  B --> C[Lock request key and find scoped original]
  C --> D[Lock customer and check prior reversal]
  D --> E{Valid original and net balance nonnegative?}
  E -->|No| F[Roll back]
  E -->|Yes| G[Append reversal with original amount and reference]
  G --> H[Reallocate and audit]
  H --> I[Commit and refresh]
~~~

`POST /ledger/84ea158d-ff2b-466f-a935-441384db7dbc/reverse` takes a new key and `{"reason":"Duplicate receipt"}`. The server supplies the full amount, current timestamp and verified actor. The reversal note stores the reason. `GET /ledger/:entryId` exposes the original's `reversedAt`, `reversedBy` and `reversedByEntryId`. No transaction update or delete route exists.

The original and its correction stay visible. Effective reports exclude both in every period. This restates prior periods, including opening balances. A credit reversal that would strand payments fails. Reverse incorrectly recorded payments first. A customer statement includes all matching history pages with whole-period totals. Opening is effective activity before the local start day. Closing equals opening plus credit minus payments through the inclusive end day.

### Limits and reconciliation

A null limit disables warnings. Zero permits no credit without a warning and has undefined utilization. Available credit is floored at zero. Utilization is a percentage rounded to two decimals with integer arithmetic. The summary exposes the current warning. A receipt keeps the warning at posting. Negative legacy balances require review. The existing upgrade preflight rolls back when it sees a historical advance, leaving source rows intact. Review the affected accounts before cutover. Never create balancing credits automatically.
