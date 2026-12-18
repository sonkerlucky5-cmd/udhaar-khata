> Historical starter reference only. See the [workspace guide](../../README.md) for current setup.

# Architecture

## Bada picture
```
Browser (Next.js client pages)
   |  supabase-js (anon key + user session JWT)
   v
Supabase
   |- Auth (email + password)
   |- Postgres: shops, customers, transactions, view customer_balances
   '- RLS: har row pe  shop_id = auth.uid()
```
Koi custom backend ya API route nahi hai. Browser seedha Supabase se baat karta hai, aur **security RLS se aati hai**, frontend ke checks se nahi.

## Folder map
| Path | Kaam |
|---|---|
| `app/layout.tsx` | Root layout, metadata, globals.css |
| `app/page.tsx` | Session dekh ke `/dashboard` ya `/login` pe bhejta hai |
| `app/login/page.tsx` | Login + signup (mode toggle). Signup pe `shop_name` metadata jata hai |
| `app/dashboard/page.tsx` | Kul baki, top 5 baki wale, reminder button |
| `app/customers/page.tsx` | List, search, add, delete |
| `app/customers/[id]/page.tsx` | Balance, udhaar/payment entry, history, reminder |
| `components/Shell.tsx` | Auth guard, topbar, bottom nav, `useShop()` context |
| `lib/supabase.ts` | Ek hi Supabase client + `isConfigured` flag |
| `lib/format.ts` | `rupees`, `toPaise`, `cleanPhone`, `waLink` |
| `supabase/schema.sql` | Tables, RLS policies, signup trigger, balance view |
| `app/globals.css` | Design tokens (CSS variables) aur saari styling |

## Data model
- `shops(id = auth user id, name, phone)`: signup pe trigger `handle_new_user` khud bana deta hai.
- `customers(id, shop_id, name, phone)`
- `transactions(id, shop_id, customer_id, type 'credit'|'payment', amount_paise > 0, note, created_at)`
- View `customer_balances` (`security_invoker = true`): `balance_paise = sum(credit) - sum(payment)`. Balance kahin store nahi hota, hamesha nikalta hai.

## Flows
- **Signup:** `auth.signUp` -> trigger shop row banata hai -> `/dashboard`.
- **Page load:** `Shell` session check karta hai, nahi mila to `/login`.
- **Entry save:** `transactions.insert({shop_id: userId, customer_id, type, amount_paise})` -> page `load()` dobara chalata hai -> balance view se naya balance aata hai.
- **Reminder:** `waLink()` `https://wa.me/91<phone>?text=...` banata hai, naye tab mein khulta hai, dukandaar Send dabata hai.

## Conventions
- Naya data screen: `Shell` mein wrap, `useShop()` se `userId`, `useCallback` wala `load()` + `useEffect`.
- Naya DB field/table: `schema.sql` mein add, RLS policy `shop_id = auth.uid()`, index.
- Class naming: `btn-*` buttons, `t-*` text colors, `hero-*` balance panels, `.row/.list` list items.
- Form validation client pe karo, lekin asli rok DB constraints (`check`) aur RLS se aati hai.

## Abhi ki limits (jaan boojh kar)
- Customer edit nahi hai. Transaction edit/delete nahi hai.
- Reminder manual hai (click-to-chat). Auto WhatsApp ke liye Business Cloud API alag kaam hai.
- Koi automated test nahi hai. Check: `npm run build` + do accounts se RLS manual test.
