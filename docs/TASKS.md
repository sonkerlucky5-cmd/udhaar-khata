# Phase/task gates

Phases are sequential; do not begin the next phase until its gate passes.

- Phase 00: audit current source, features, configuration and risks; report findings before implementation.
- Phase 00.1: restore/merge documentation and phase plan.
- Phase 01: workspace, preserve frontend, backend/contracts scaffold, middleware, health, env examples and root commands; install/build/typecheck/tests.
- Phase 02: versioned SQL, pool, RLS review and disposable DB validation (not started).
- Phase 03: Supabase JWT verification; keep browser auth until parity.
- Phase 04: customer and ledger API with tenant checks and integer paise.
- Phase 05: dashboard summaries/trends/overdue integration.
- Phase 06: manual reminders and reporting behavior; no fake auto-send.
- Phase 07: mobile/accessibility, release, docs and staging checks.
- Phase 08: optional automation only with provider, consent and operational controls.

Original feature tasks retained: customer edit; optional transaction due dates/overdue priority; transaction delete/undo; CSV history in rupees; Hindi/English toggle; six-month CSS/SVG recovery chart; final 375px/loading/empty/error polish. Current code contains implementations; tests remain outstanding.
