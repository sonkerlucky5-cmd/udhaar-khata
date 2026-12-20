# Phase 02 relationships

```mermaid
erDiagram
 AUTH_USERS ||--o{ SHOP_MEMBERS : joins
 SHOPS ||--o{ SHOP_MEMBERS : authorizes
 SHOPS ||--o{ SHOP_INVITATIONS : issues
 SHOPS ||--o| SHOP_SETTINGS : configures
 SHOPS ||--o{ CUSTOMERS : serves
 CUSTOMERS ||--o{ LEDGER_ENTRIES : owes
 SHOP_MEMBERS ||--o{ LEDGER_ENTRIES : posts
 LEDGER_ENTRIES ||--o| LEDGER_ENTRIES : reverses
 LEDGER_ENTRIES ||--o{ PAYMENT_ALLOCATIONS : payment
 LEDGER_ENTRIES ||--o{ PAYMENT_ALLOCATIONS : credit
 CUSTOMERS ||--o{ REMINDERS : receives
 CUSTOMERS ||--o| REMINDER_PREFERENCES : controls
 SHOP_MEMBERS ||--o{ NOTIFICATIONS : receives
 SHOP_MEMBERS ||--o{ AUDIT_LOGS : acts
 SCHEMA_MIGRATIONS { uuid id PK }
```

Each customer reference includes shop_id. Both allocation targets include the same customer_id and shop_id. Actors reference the membership pair. Migration history belongs to the installation.
