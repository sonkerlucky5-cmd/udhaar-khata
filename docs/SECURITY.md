# Security

- Frontend receives only Supabase URL and anon public key. Never expose service-role or DB passwords.
- Server env files are ignored; examples contain placeholder/default values.
- Express foundation enables Helmet, explicit CORS, request-size limit, rate limiting, structured errors, and redacted auth/cookie headers.
- Readiness must remain honest about database configuration until a real connection check exists.
- RLS remains the tenant data boundary. UI filters are not security controls.
- Phase 02 reviews policy behavior and two-tenant isolation; Phase 03 verifies JWT signature, issuer/audience, and expiry.
- Never log tokens, keys, passwords, or unnecessary ledger contents.
- This work must not modify a production database.

See the [planned security design](ARCHITECTURE.md#authentication-and-isolation) and [acceptance criteria](TASKS.md) for future phases.

## Phase 02 boundary

The dedicated udhaar_app login has no ownership or RLS bypass. FORCE RLS covers khata tables. Migration owners require bypass for the scoped membership lookup and posting triggers. Functions pin their search path and public execution is revoked. The app can read scoped views, write customers and post entries. Administration without explicit grants stays closed.

Only trusted backend code may set khata.actor and khata.shop inside a transaction. These settings are assertions from the server. Anyone holding the database login can set them, so never accept arbitrary SQL or expose the login. Phase 03 must verify JWTs before calling transaction(). Active membership is checked again by policies. Keep khata outside exposed REST schemas. Legacy public grants remain during migration.

## Phase 03

Express verifies ES256/RS256 through jose against the configured JWKS, including issuer, authenticated audience, exp, iat presence and UUID subject. The SDK refreshes sessions. Short token lifetimes limit logout exposure. Membership revocations apply to subsequent API calls even with a valid token. Authentication endpoints use per-process IP throttling and exact browser origin CORS. Configure Supabase password and email throttling separately.

Use only trusted TLS origins outside local development. Logs omit request URLs, headers and bodies. Never log invitation codes. Protect the browser against script injection because the Supabase SDK persists sessions. The selected shop is a preference only. The database checks confirmed invitation email. Migration 011 scopes privileged operations to fixed search paths and explicit grants. Legacy public tables remain a separate security boundary. See [role coverage](RBAC.md).
