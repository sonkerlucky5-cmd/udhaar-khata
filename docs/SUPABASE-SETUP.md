# Supabase development setup

1. Use a separate development Supabase project with Email authentication and confirmation enabled. Configure password strength, email and sign-in rate limits and short access-token lifetimes. Require asymmetric ES256 or RS256 signing with published JWKS. Symmetric tokens are rejected.
2. Set Site URL to http://localhost:3000 and allow exact redirects http://localhost:3000/verify and http://localhost:3000/reset. Use exact HTTPS equivalents for staging. The UI constructs fixed paths from its origin.
3. Copy frontend/.env.example to frontend/.env.local. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY for the same project. Set NEXT_PUBLIC_API_BASE_URL to http://localhost:4000/api/v1.
4. In backend/.env set SUPABASE_URL to the same project origin without trailing slash, FRONTEND_ORIGIN to http://localhost:3000, INVITE_HOURS to 48 and DATABASE_URL to the restricted login. See [local database setup](DATABASE-SETUP.md). The database must contain that project's auth.users with email and email_confirmed_at. Apply migrations through 011 using the separate local migration account. Hosted migration execution is outside the local runner.
5. Run npm run dev. Use /signup, confirm the email, sign in, select a shop or use /onboarding. Under /staff generate a code and share privately with a test recipient who signs in and opens /invite. Use /profile to change password. Verify /forgot and /reset using a development mailbox.
6. Check revocation in a second session, token rotation, logout and two separate shops. Never use production accounts. Local checks use npm run db:test and, after npm run build, npm run test:auth -w frontend with Chrome installed.

For 401 check issuer, signing key, clock and audience. For 403 check membership, role and confirmed invitation email. For 409 check existing ownership, pending invitations and last-owner rules. For 503 check JWKS availability and the restricted database login. Keep secret values out of logs.
