# Payment allocation

Post `{"type":"PAYMENT","amountPaise":"600000"}` with a fresh Idempotency-Key to the customer ledger. The user must be an active member. A payment exceeding total outstanding returns 409 `INSUFFICIENT_BALANCE`.

~~~mermaid
flowchart TD
  A[Validated payment] --> B[Lock key and customer row]
  B --> C{Enough outstanding?}
  C -->|No| D[Roll back and return conflict]
  C -->|Yes| E[Append payment]
  E --> F[Exclude reversals and their originals]
  F --> G[Order credits by due date, occurrence and UUID]
  G --> H[Intersect cumulative credit and payment ranges]
  H --> I{Every payment fully assigned?}
  I -->|No| D
  I -->|Yes| J[Write audit event and commit]
~~~

Migration 004 defines `khata.allocate`. Dated credits settle earliest first. Undated credits follow all dated credits. Equal dates use the oldest occurrence and then ascending transaction UUID. Payments use occurrence and UUID. For each ordered stream, a row occupies its cumulative paise interval. The length of its intersection with an opposite interval is the allocation. Only positive intersections produce rows.

| Credit | Original | Applied | Remaining |
|---|---:|---:|---:|
| A, earliest due | ₹5,000 | ₹5,000 | ₹0 |
| B, next due | ₹3,000 | ₹1,000 | ₹2,000 |
| C, undated | ₹2,000 | ₹0 | ₹2,000 |

The summary returns `"outstandingPaise":"400000"`. The payment detail returns two allocation pairs. A later backdated credit or a reversal can change the pairs. They are derived records. Posted entries and audits are immutable.

All writes use READ COMMITTED. After obtaining the customer row lock, a separate balance query sees the prior writer's commit. The database trigger rebuilds allocations for just this shop and customer, validates payment coverage and appends the audit before commit. A failed audit rolls everything back. Rebuilding a long history carries a cost. Measure on representative data before changing the algorithm.
