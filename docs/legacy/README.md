> Historical starter reference only. See the [workspace guide](../../README.md) for current setup.

# Udhaar Khata

Dukandaar login karke customers ka udhaar likhe, balance dekhe aur WhatsApp pe reminder bheje.
Stack: Next.js (App Router, TypeScript) + Supabase (Auth, Postgres, RLS). Styling plain CSS, colors CoolHue palette se.

## Setup (step by step)

1. **Node.js LTS** install karo (nodejs.org).
2. **Supabase** pe naya project banao (supabase.com).
3. Supabase ke **SQL Editor** mein `supabase/schema.sql` ka poora code paste karke **Run** karo.
   Isse tables, security rules (RLS), signup trigger aur balance view ban jayenge.
4. **Authentication -> Sign In / Providers -> Email**: testing ke liye "Confirm email" band kar sakte ho (warna signup ke baad email confirm karna padega).
5. **Project Settings -> API** se **Project URL** aur **anon public key** copy karo.
6. Is folder mein `.env.local.example` ko copy karke `.env.local` banao aur dono values daalo.
7. Terminal mein:
   ```
   npm install
   npm run dev
   ```
8. Browser mein http://localhost:3000 kholo, signup karo, customer add karo.

## Deploy (Vercel)

1. Code GitHub pe push karo (`.env.local` push nahi hoti, `.gitignore` mein hai).
2. vercel.com pe repo import karo.
3. Environment Variables mein `NEXT_PUBLIC_SUPABASE_URL` aur `NEXT_PUBLIC_SUPABASE_ANON_KEY` daalo.
4. Deploy karo, live link demo ke liye ready.
5. Supabase -> Authentication -> URL Configuration mein Vercel ka link Site URL ke roop mein daalo.

## Features

- Signup / login (email + password)
- Customer add, search, delete (phone 10 digit validate hota hai)
- Udhaar diya / Payment mili entries, history ke saath
- Total baki aur sabse zyada baki wale top 5 customers
- WhatsApp reminder: `wa.me` link khulta hai, message pehle se likha hota hai, dukandaar bas Send dabata hai

## Zaroori baatein

- `service_role` key kabhi frontend ya GitHub pe mat daalo. Is project mein uski zarurat nahi.
- RLS ON hai, har dukandaar sirf apna data dekh sakta hai. Do alag accounts banake test karo.
- Paisa `amount_paise` (integer) mein store hota hai, jaise 150.50 rupees = 15050.
- Auto reminder (bina click ke) ke liye WhatsApp Business Cloud API chahiye, jisme Meta verification, template approval aur charges lag sakte hain. Isliye ye project click-to-chat use karta hai.

## Colors (CoolHue palette)

| Kaam | Gradient |
|---|---|
| Brand (topbar, avatar) | #CE9FFC -> #7367F0 |
| Baki / udhaar | #FEB692 -> #EA5455 |
| Payment mili | #81FBB8 -> #28C76F |
| WhatsApp / info | #ABDCFF -> #0396FF |

## Codex ke saath build karna

`AGENTS.md` (rules), `docs/ARCHITECTURE.md` (structure) aur `docs/TASKS.md` (kaam ki list) Codex ke liye hain.
Prompt: "AGENTS.md aur docs/ARCHITECTURE.md padho, phir docs/TASKS.md ka Task 1 karo."

## Aage Codex se kya add karwa sakte ho

- Customer edit karna
- Due date aur "overdue" tag
- CSV / PDF export
- Hindi / English toggle
