# Authorization

## Membership
```mermaid
sequenceDiagram
 Browser->>Express: Request selected shop
 Express->>Express: Authenticate access token
 Express->>PostgreSQL: BEGIN and set local verified actor and requested shop
 PostgreSQL->>PostgreSQL: Check active membership
 PostgreSQL-->>Express: Role or denial
 Express->>PostgreSQL: Authorized query under RLS or rollback
 PostgreSQL-->>Express: Scoped result
```

The restricted login uses transaction-local settings. Discovery, creation and acceptance run without a selected shop through narrowly granted functions. Owner mutations serialize on the shop row and recheck authority. Revocation preserves membership history and denies subsequent requests.

## Invitation acceptance
```mermaid
sequenceDiagram
 Owner->>Express: Invite staff email
 Express->>PostgreSQL: Store SHA-256 digest and expiry
 Express-->>Owner: One-time display of 256-bit code
 Owner-->>Staff: Private manual handoff
 Staff->>Express: POST code after sign-in
 Express->>PostgreSQL: Check digest, expiry, cancellation and confirmed auth.users email
 PostgreSQL->>PostgreSQL: Consume, activate STAFF and audit atomically
 PostgreSQL-->>Express: Shop ID
```

No invitation email sender is configured. An owner can cancel a pending invitation. Active members cannot be invited again. Never send a code in a URL.
