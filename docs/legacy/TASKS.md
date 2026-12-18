> Historical starter reference only. See the [workspace guide](../../README.md) for current setup.

# Tasks (Codex ko ek ek karke do)

Har task ke liye prompt: **"AGENTS.md aur docs/ARCHITECTURE.md padho, phir docs/TASKS.md ka Task N karo."**

## Task 1: Customer edit
Customers list/detail pe naam aur phone edit karne ka option.
- Done: phone 10 digit validate, save ke baad list/detail update, `npm run build` pass.

## Task 2: Due date aur overdue
`transactions` mein optional `due_date date` add karo (schema.sql ke end mein migration block). Udhaar entry form mein due date. Jo customer ka balance baki hai aur sabse purani unpaid due date nikal gayi ho use "Der ho gayi" tag (`t-due`) dikhao.
- Done: dashboard pe overdue customers pehle aayein.

## Task 3: Transaction delete / undo
Galat entry hatane ka option, confirmation ke saath.
- Done: balance turant sahi ho, RLS ke bina kisi aur ki entry delete na ho.

## Task 4: CSV export
Customer detail pe "History download karo" button: date, type, amount (rupees), note ka CSV.
- Done: Excel mein sahi khule, amount rupees mein.

## Task 5: Hindi / English toggle
`lib/i18n.ts` mein ek chhota dictionary, topbar mein toggle, choice `localStorage` mein.
- Done: login, dashboard, customers, detail ke saare labels dono language mein.

## Task 6: Dashboard recovery chart
Pichle 6 mahine ka udhaar diya vs payment mili, bina nayi library ke simple CSS/SVG bars se, `--g-due` aur `--g-paid` colors mein.
- Done: mobile pe fit, data na ho to empty state.

## Task 7: Final polish
375px pe sab pages check, focus states, loading/empty/error states, README update.
