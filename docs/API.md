# Express API

Base `/api/v1`. Health endpoints are public. GET /health/live returns process status. GET /health/ready checks the restricted login, balance view and Phase 04 posting column. It returns 503 for unconfigured or unavailable storage.

Use Authorization Bearer with a Supabase user access token for all routes below. Successful responses wrap data in `{data}`. POST creation returns 201, acceptance and reads/updates return 200. Errors include a machine-readable error.code. Handle 400 validation, 401 reauthentication, 403 role or membership denial, 404 scoped resource missing, 409 conflict, 429 throttling and 503 dependency failure.

| Method | Path | Input or result |
|---|---|---|
| GET | /auth/me | Verified ID and email |
| GET | /shops | Active shops with role |
| POST | /shops | name, 1–100 trimmed characters |
| GET | /shops/:shopId | Name, timezone and role |
| PATCH | /shops/:shopId | Owner changes name |
| GET | /shops/:shopId/members | Owner receives membership IDs, user IDs, roles and activity |
| PATCH | /shops/:shopId/members/:id | Owner sets role OWNER or STAFF |
| DELETE | /shops/:shopId/members/:id | Owner revokes membership |
| POST | /shops/:shopId/invitations | Owner provides email, receives ID and single-display token |
| GET | /shops/:shopId/invitations | Owner receives status timestamps without digest |
| DELETE | /shops/:shopId/invitations/:id | Owner cancels pending invitation |
| POST | /invitations/accept | token and confirmed matching identity required |

Use membership row IDs for member mutations. Password operations use the Supabase SDK directly.

## Phase 04 shop routes

Prefix all rows with `/api/v1/shops/:shopId`. The 18 operations below bring the total to 32 method and path pairs including health. Request and response types live in `packages/contracts/src/ledger.ts`. A successful read or update returns 200. Created customers and immutable postings return 201. Bearer tokens and active membership are mandatory. Both roles have access unless marked owner.

| Method | Path | Result |
|---|---|---|
| POST | /customers | Create a profile. Only an owner can supply a credit limit |
| GET | /customers | Customer page with balances |
| GET | /customers/:customerId | Profile, balance and overdue |
| PATCH | /customers/:customerId | Change supplied fields. Owner controls the limit |
| POST | /customers/:customerId/archive | Owner archives a settled account |
| POST | /customers/:customerId/restore | Owner restores an account |
| POST | /customers/:customerId/ledger | Credit or payment receipt |
| GET | /customers/:customerId/ledger | History page, including corrections |
| GET | /customers/:customerId/summary | Lifetime credit, payments, remaining, aging and limit |
| GET | /customers/:customerId/statement | Owner gets period totals and history for export |
| GET | /ledger | Shop history page |
| GET | /ledger/:entryId | Entry, correction metadata and current allocation pairs |
| POST | /ledger/:entryId/reverse | Owner submits a reason and receives the correction receipt |
| GET | /dashboard | Snapshot of metrics, trends, overdue, top and recent activity |
| GET | /dashboard/trends | Six local months in ascending order |
| GET | /dashboard/overdue | Page ordered by descending overdue balance |
| GET | /dashboard/top-customers | Up to five highest outstanding balances |
| GET | /dashboard/recent-transactions | History page, ten rows by default |

### Query and retry conventions

* List pages use `{"data":{"items":[],"nextCursor":null}}`. Limit is 1–100 with a default of 25 unless specified. Use the opaque cursor unchanged with the same filters. Invalid cursors return 400.
* Customer search `q` matches names and phone digits. Choose `status=active|archived|all`, `balance=all|outstanding|settled|overdue|advance`, `sort=name|newest|balance|overdue`. Defaults are active, all balances and name ascending. Other orders descend. The overdue dashboard page fixes its own filter and sort.
* History and recent activity accept `q` for name or note, `type=CREDIT|PAYMENT|REVERSAL` and inclusive `from` and `to` dates in YYYY-MM-DD. Statements accept dates and page controls only. Entries sort by occurrence then ID descending.
* Supply `Idempotency-Key` on ledger POST and reverse. Retry unchanged input with the same key for the original 201 result. Conflicting reuse, overpayment, already reversed entries, a nonzero archive balance or an unconfirmed potential duplicate return 409. Illegal amounts, keys or dates return 400. Amounts are digit strings in paise.
* The `X-Request-Id` response header correlates logs and errors. One example is `{"error":{"code":"INSUFFICIENT_BALANCE","message":"insufficient balance","requestId":"d9562e88-df91-4d58-90d9-76915efebe86"}}`.

See [customer requests](CUSTOMERS.md), [credit and reversal requests](LEDGER.md), [payment example](PAYMENT-ALLOCATION.md), [dashboard fields](DASHBOARD-METRICS.md) and [verification](TESTING.md).
