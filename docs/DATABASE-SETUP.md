# Local PostgreSQL setup

Use Node 22 and run `npm ci --offline=false` from the workspace root. Run `npm run db:test` for disposable PostgreSQL 17 clusters with random credentials and a minimal auth.users fixture. These tests need permission to spawn local processes. They never use a configured database for test data.

For manual work use a separate local Supabase cluster with auth.users. Use a dedicated database named udhaar_dev or udhaar_test on loopback. The migration account needs schema and role creation and BYPASSRLS for protected backfill and helper ownership. Use a clean cluster without a preexisting udhaar_app role.

Keep MIGRATION_DATABASE_URL in the migration shell only. Use a PostgreSQL URI with host 127.0.0.1, explicit port and database name, without parameters. Follow [migration instructions](MIGRATIONS.md). After migration use psql's interactive `\password udhaar_app` with a generated secret. Set DATABASE_URL in backend/.env for this restricted login only. DB_POOL_SIZE defaults to 5. Connection timeout is 5 seconds, idle timeout 30 seconds and statement timeout 10 seconds.

Run `npm run dev:backend`. GET /api/v1/health/ready checks the login and balance view, returning 200 when available or 503 otherwise. The browser still uses the legacy public tables. Keep test data isolated from production.
