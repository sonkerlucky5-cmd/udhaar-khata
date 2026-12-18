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
