# Authentication

Supabase handles credentials and session persistence. Express accepts only signed authenticated user access tokens. Local fixtures sign ephemeral tokens in tests only.

## Signup and onboarding
```mermaid
sequenceDiagram
 participant U as Browser
 participant A as Supabase Auth
 participant E as Express
 participant D as PostgreSQL
 U->>A: Sign up with email and password
 A-->>U: Confirmation link to /verify
 U->>A: Confirm and sign in
 U->>E: GET shops with bearer token
 U->>E: POST shops with name if needed
 E->>D: Lock actor and create shop, owner and audit atomically
 D-->>U: Shop ID through API
```
One initial owned shop per user. Multiple memberships can come through invitations. Selection stores only a user-scoped preference. The API rechecks every shop request.

## Login and JWT
```mermaid
sequenceDiagram
 Browser->>Supabase: Email sign-in
 Supabase-->>Browser: Session
 Browser->>Express: Bearer access token
 Express->>Supabase: Retrieve cached project JWKS as needed
 Express->>Express: Verify signature, issuer, audience, expiry and subject
 Express-->>Browser: Identity or 401
```

## Session refresh
```mermaid
sequenceDiagram
 Browser->>Supabase: SDK refreshes session before expiry
 alt valid refresh
 Supabase-->>Browser: Rotated session
 Browser->>Express: Next request uses current access token
 else expired
 Browser->>Browser: Clear protected UI and return to login
 end
```

Use /forgot for an email link to /reset. Both reset and profile use the SDK updateUser flow. Supabase may require recent authentication. Sign out ends the local session. Previously issued access tokens may remain valid through expiry.
