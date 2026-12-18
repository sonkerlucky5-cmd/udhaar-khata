> Historical starter reference only. See the [workspace guide](../../README.md) for current setup.

# AGENTS.md - Udhaar Khata (Codex ke liye instructions)

Pehle `docs/ARCHITECTURE.md` padho, phir `docs/TASKS.md` mein se jo task bola jaye wahi karo.

## Project
Dukandaar ke liye udhaar khata web app. Next.js 15 (App Router, TypeScript) + Supabase (Auth, Postgres, RLS). Plain CSS, koi Tailwind nahi.

## Commands
- Install: `npm install`
- Dev: `npm run dev`
- **Har task ke baad `npm run build` pass hona chahiye.** Fail ho to fix karo, phir hi khatam bolo.

## Rules (todna mana hai)
1. **Paisa hamesha integer paise mein** (`amount_paise`). Screen pe sirf `rupees()` se dikhao, input ko `toPaise()` se convert karo. Float store mat karo.
2. **Security:** Supabase `service_role` key kabhi code, `.env` example ya frontend mein mat daalo. Sirf anon key use hoti hai. Har table pe RLS ON rehta hai.
3. **Schema badalna ho** to `supabase/schema.sql` update karo aur naye SQL ko alag migration block ke roop mein file ke end mein comment ke saath daalo. Purani tables drop mat karo.
4. **Pages `'use client'` hain** aur `components/Shell.tsx` mein wrap hote hain (login check + nav). Naya page bhi `Shell` mein wrap karo, aur `useShop()` se `userId` aur `shopName` lo.
5. **Supabase client sirf `lib/supabase.ts` se import karo.** Naya client mat banao.
6. **Colors sirf `app/globals.css` ke CSS variables se** (`--g-brand`, `--g-due`, `--g-paid`, `--g-info`). Gradient wali surface pe dark ink text. Naye hex colors mat banao.
7. **Dependencies:** bina zarurat naya package install mat karo. Karna pade to batao ki kyun.
8. **Chhote, ek-task-ke-ek-change:** jo maanga gaya sirf wahi badlo. Bina bole bade refactor mat karo.
9. Text Hinglish mein, saaf aur chhota. Error message mein batao kya galat hua aur kya karna hai.
10. Demo/test data mein fake phone numbers hi rakho.

## Done kab hota hai
- `npm run build` pass
- Mobile (375px) pe UI theek
- Empty, loading aur error states hain
- Kya badla, kaun si files, aur kaise test kiya: end mein 3-4 line mein batao
