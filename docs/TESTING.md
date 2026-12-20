# Verification

Use Node 22 or a compatible newer LTS. Install the workspace lockfile and run the following from the repository root in a clean development environment. Leave runtime database and Supabase secrets unset. Use a frontend build with the default local API URL and no provider credentials for the browser fixture.

~~~powershell
npm run lint
npm run typecheck
npm run build
npm run test
npm run db:test
npm run test:auth -w frontend
~~~

Do not run the Next build alongside lint or typecheck. Generated type files change during the build. The backend prebuild compiles the shared contracts. The health tests expect 200 live and 503 unconfigured readiness. Integration tests expect 200 readiness after migration 012.

`npm run db:test` creates disposable PostgreSQL 17 clusters in temporary directories and binds them to loopback. It uses a transient admin for setup and a restricted user for the API. It generates synthetic users, short-lived ES256 tokens and a loopback JWKS endpoint. It does not require a hosted database. The test client resets the in-process IP counters between independent groups. It never changes production limits.

* The Phase 02 checks cover initial setup, checksum rejection, repeat migration, isolation, rollback, immutable history, allocation, migration from a synthetic legacy snapshot and rejection of an advance with the source still intact.
* Phase 03 exercises invalid and expired tokens, onboarding, membership, invitations, owner safeguards and revocation.
* Phase 04 exercises customer search and cursors, duplicates, archive and restore, role denials, cross-shop object IDs, decimal validation, BIGINT maximum, effective statements, tied dates and UUID order, overpayment, simultaneous retries, audit rollback, credits, partial payments, both reversal types, all eight audit actions, zero months, Kolkata midnight and aging boundaries.
* To check the concurrency result, start at 100000 paise. Two 70000 requests with independent keys must yield one 201 and one 409 with 30000 remaining. Two matching requests with one key must return identical receipts and leave one audit record.

### Browser integration

Chrome is required by default. Set `BROWSER_CHANNEL` to a locally available supported channel if needed. The signed-out suite checks 375px layout and guards. Run the signed-in suite in PowerShell after the build.

~~~powershell
$env:LEDGER_BROWSER='1'
try { npm run db:test } finally { Remove-Item Env:LEDGER_BROWSER }
~~~

The fixture launches Next on a private loopback port and seeds the browser SDK session with a local signed identity. Playwright forwards API calls to the running integration server. Other external traffic is blocked. The test covers creation, invalid precision, credit, staff payment, role visibility, owner correction, CSV escaping, a manual link without sending, dashboard refresh and language switching. It bypasses hosted sign-in and real CORS configuration. Verify actual Supabase issuance, refresh, recovery, provider grants and allowed deployment origins separately in an authorized test environment.
