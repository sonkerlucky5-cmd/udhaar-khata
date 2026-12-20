# Customers

All paths below start at `/api/v1/shops/:shopId`. The selected shop comes from the route. Express verifies the Supabase access token and PostgreSQL checks active membership on every request. Both roles can search, read, add and edit. Only owners may supply `creditLimitPaise`, archive or restore.

### Create a customer

~~~mermaid
sequenceDiagram
  participant UI as Shopkeeper or staff
  participant API as Express
  participant DB as PostgreSQL
  UI->>API: POST customers with bearer token
  API->>API: Verify JWT and validate fields
  API->>DB: Begin scoped transaction and check membership
  API->>DB: Serialize shop duplicate check
  alt Matching name or phone without confirmation
    DB-->>API: Duplicate candidate
    API-->>UI: 409 POSSIBLE_DUPLICATE
  else New or confirmed
    API->>DB: Insert customer and audit events
    DB-->>API: Commit
    API-->>UI: 201 with profile
  end
~~~

~~~http
POST /api/v1/shops/{shopId}/customers
Authorization: Bearer <user-access-token>
Content-Type: application/json

{"name":"Sample","phone":"09876543210","address":"Market","notes":"Counter 2","creditLimitPaise":"200000"}
~~~

The response includes the following fields. IDs in examples are synthetic.

~~~json
{"data":{"id":"a036ffc4-f9fd-4dc3-b14b-fbf4ee9d017a","name":"Sample","phone":"+919876543210","creditLimitPaise":"200000","outstandingPaise":"0","overduePaise":"0","archivedAt":null}}
~~~

The full profile includes `shopId`, `address`, `notes`, `createdBy`, `createdAt`, `updatedAt`, `earliestOverdueDate`, `daysOverdue` and `reconciliationRequired`. Historical creator IDs can be null. Omit an optional value on PATCH to preserve it. Send null to clear it. The name is required on creation. The Indian phone format accepts ten digits with optional 0, 91 or +91, spaces, parentheses and hyphens. Unknown historical formats remain available for review. No manual WhatsApp link is generated for an invalid number.

A matching name ignoring case or a normalized phone triggers a conflict, including archived contacts. Check the search results before explicitly retrying with `"confirmDuplicate":true`. Editing an unrelated field on a shared contact does not require reconfirmation.

### Find and manage

`GET /customers?q=98765&status=active&balance=overdue&sort=balance&limit=20` returns `data.items` and `data.nextCursor`. Pass the cursor on the next request and keep the same filters. Start a new search if filters change. Stable ordering uses ID as the tie-breaker. Concurrent changes to a sort field can move records between requests.

Use `PATCH /customers/:customerId` with `{"name":"Sample Store"}`. Archive a settled profile with `POST /customers/:customerId/archive`. The owner can restore it with `POST /customers/:customerId/restore`. History remains readable while archived. Restore before editing or posting.
