# Architecture

## Current topology

```text
Shopkeeper browser
  ├─ Next.js client app (frontend :3000)
  │    └─ supabase-js anon key + user JWT → Supabase Auth/Postgres/RLS
  │         └─ wa.me click-to-chat → customer's WhatsApp
  └─ Express foundation (backend :4000)
       ├─ /api/v1/health/live
       └─ /api/v1/health/ready
```

Express currently serves health routes only; it is not a data proxy. Existing browser/Supabase integrations remain enabled. Target architecture after database/auth phases is Next.js → authenticated Express API → pooled PostgreSQL with RLS; Supabase Auth remains the identity provider.

## Workspace map

| Path | Responsibility |
|---|---|
| `frontend/app` | App Router pages and CSS |
| `frontend/components` | Shell/navigation and UI |
| `frontend/lib/supabase.ts` | Existing anon-key browser client |
| `backend/src/app.ts` | Express middleware and health routes |
| `backend/src/config` | Validated server environment |
| `backend/src/db` | Reserved for Phase 02 pool/query setup |
| `backend/src/middleware` | Reserved auth/validation/error middleware |
| `backend/src/modules` | Domain modules reserved for later phases |
| `packages/contracts` | Shared schemas/types |
| `supabase` | Existing SQL; versioned migration work in Phase 02 |

## Existing data model and behavior
`shops(id = auth.users.id)`, `customers(id, shop_id, name, phone)`, `transactions(id, shop_id, customer_id, type, amount_paise, note, due_date, created_at)`, and `customer_balances` derived view. Money is integer paise. RLS is intended to isolate each shop; transaction policy requires review in Phase 02.

Preserved workflows: customer create/edit/search/delete, credit/payment entries, due dates/overdue dashboard, recovery chart, CSV, persisted Hindi/English preference, manual WhatsApp click-to-chat.

## Previous architecture notes
The original design was browser → Supabase directly with no custom backend. That remains true for domain data today while Express is introduced incrementally. The original folder map and notes are retained here by describing the current paths and migration boundary.

## Original application flows (retained)
- **Signup:** Supabase Auth `signUp` sends `shop_name` metadata; the database trigger creates the shop row; a session redirects to dashboard, while confirmation-required signup instructs the user to confirm email.
- **Page load:** Next client checks the session; `Shell` redirects unauthenticated users to `/login` and loads the shop name.
- **Ledger entry:** browser sends `{shop_id: userId, customer_id, type, amount_paise}` to Supabase; the balance view derives credit minus payment.
- **Reminder:** `waLink()` creates a `https://wa.me/91...` link with a prefilled message; the shopkeeper reviews and sends it.
- **Screen conventions:** authenticated screens are wrapped in `Shell`, obtain shop context with `useShop()`, and use the single `frontend/lib/supabase.ts` client. New schema fields require RLS, an index, and a migration.

## Original limitations and migration notes
There is no custom domain API implementation yet. Reminder sending remains manual. Existing database setup and auth behavior must remain available until the equivalent API path is implemented and verified. The current SQL should be converted into versioned migrations in Phase 02; the transaction policy needs review before API rollout.
