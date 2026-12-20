# Local migrations

Run from the repository root after [local setup](DATABASE-SETUP.md).

1. Freeze legacy writes and take a backup. Record counts, IDs, timestamps and per-shop/customer balances. Inspect nulls, duplicate references, orphan customers, invalid dates and advance payments.
2. Run `npm run db:status`. For a clean database run `npm run db:migrate`. For a disposable clone of the supplied public schema use `npm run db:migrate -- upgrade`. A mode mismatch on initial creation aborts.
3. The runner serializes changes with an advisory transaction lock. SHA-256 covers normalized SQL, including legacy.sql with migration 008. Append new numbered files. Missing or changed applied files abort. All pending migrations commit together.
4. Upgrade locks source tables, blocks cross-shop rows and negative running balances ordered by timestamp and ID, copies identities, derives owner memberships, preserves entries and rebuilds FIFO allocations before enforcing posting triggers. Legacy rows lack actor history so imports attribute them to the original shop owner. Missing due dates stay null. Compare every customer balance against the legacy view before commit. Investigate flagged advances or ambiguous timestamp ties manually. Never discard rows to pass reconciliation.
5. Recheck status and counts. Verify policies with two tenants. This is a snapshot. Later legacy writes are not synchronized. Rehearse again on a fresh clone before a future coordinated cutover.

## Backup and rollback

Use a local psql service definition named khata_dev for the disposable source. Run `pg_dump --format=custom --file=khata.dump --dbname=service=khata_dev` outside the checkout and protect the backup. Inspect with `pg_restore --list khata.dump`. Prepare a separate clean database with matching roles and extensions. Restore using `pg_restore --exit-on-error --single-transaction --dbname=service=khata_restore khata.dump`. Compare membership, customer counts, IDs, balances, policies and checksums. A failed run rolls back automatically. After commit keep the legacy app on public tables and investigate in a restored clone if totals or isolation differ. Never overwrite the source.
