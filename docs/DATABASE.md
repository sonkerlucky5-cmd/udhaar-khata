# Database

[Local setup](DATABASE-SETUP.md) | [Relationships](ER-DIAGRAM.md) | [Migration and restore](MIGRATIONS.md)

The browser uses Supabase only for identity. Twelve migrations under backend/migrations create a separate khata schema. Supabase auth.users supplies identity. The new schema stores no user passwords. All tables have UUID IDs and creation/update timestamps. Mutable rows update their timestamp through triggers.

| Table | Key fields and constraints |
|---|---|
| shops | Independent shop ID, nonblank name, phone and timezone defaulting to Asia/Kolkata |
| shop_members | Unique shop and auth user pair, active flag, OWNER or STAFF |
| shop_invitations | Email, unique token hash, expiry and acceptance time |
| customers | Nonblank name, phone, address, notes, credit limit, creator and archive timestamp. Owner archive requires zero balance |
| ledger_entries | CREDIT, PAYMENT or REVERSAL, positive bigint paise, credit-only due date, occurrence time, creator, note, unique shop idempotency key and single reversal per original |
| payment_allocations | Positive paise per unique payment and credit pair, matched on shop and customer |
| reminders | Channel, status, creator, optional unique provider ID. LINK_CREATED records manual intent |
| reminder_preferences | One opt-in flag per customer, off by default |
| notifications | Member recipient, body and optional read time |
| audit_logs | Append-only actor, action and entity ID for new postings |
| shop_settings | One language choice per shop, hi or en |
| schema_migrations | Unique filename, checksum and application time, migration administrator only |

## Posting and reporting

Use the transaction helper with verified identities. PostgreSQL serializes customer writes using a row update. Posting recomputes derived FIFO allocations by due date, nulls last, then occurrence and ID. Payments must be fully allocated. Reversals exclude the matched original and retain both records. A credit reversal that strands payments rolls back. Only owners can reverse. Duplicate keys fail with 23505. The ledger API serializes retries by shop and key before inserting.

Four security-invoker views expose effective balances. customer_balances includes zero balances. overdue_customers sums unpaid portions strictly before shop-local today. shop_financial_summary totals outstanding and overdue. monthly_financial_summary groups effective activity in its original local month. Reports change retroactively after reversal. Use descending (occurred_at,id) cursors for ledger pages and (created_at,id) for active customers. Keep bigint values as decimal strings in Node.

Legacy public tables retain their original policies and destructive deletion semantics until cutover. Never use the legacy delete flow on real financial history.

Migration 011 adds cancelled_at, a unique pending email index, scoped discovery, onboarding and invitation and membership management functions. See [authorization](AUTHORIZATION.md).

### Migration 012

`012_ledger.sql` adds customer address, notes, optional BIGINT credit limit and creator membership reference. Existing creators remain unknown where no reliable actor exists. Recognized Indian phone numbers normalize to +91. A nonunique per-shop phone index allows shared numbers. The customer event trigger protects limits and records create, edit, archive, restore and limit actions. Internal timestamp touches generate no customer audit.

Posting metadata adds `request_hash` and `limit_warning`. The reversal reason uses the existing note with a new check on future writes. The existing posting trigger function keeps the lock and allocation behavior and names new audit events explicitly. Historical entries and audits remain unchanged. Request receipts never include key or hash. Readiness checks the new posting column. Run the [isolated tests](TESTING.md) before a reviewed upgrade.

Version 012 keeps 12 tables, 15 policies and four views, with 31 indexes and 23 foreign keys. Legacy advances stop upgrade for explicit review. No historical deletion or automatic adjustment occurs. For rollback keep writers stopped, preserve both schemas and restore a verified pre-upgrade backup to an isolated environment. Reconcile any new postings before switching versions.
