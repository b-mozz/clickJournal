---
type: infrastructure
---
# Database migrations keep local and test schemas aligned

## Purpose

The migration runner creates the database schema used by the web app, worker,
and integration tests. A consistent, forward-only migration history lets each
process start against the same schema without requiring a separately managed
database service.

## Where it lives

- `packages/db/prisma/migrations/`: ordered SQL migrations.
- `packages/db/src/apply-migrations.ts`: shared runner used by the local
  database server and the in-memory test database.
- `apps/db-server/src/index.ts`: starts PostgreSQL and applies pending
  migrations before reporting readiness.

## Contract

- Migrations are append-only. Schema differences are corrected with new
  migrations, not edits to applied files.
- The merged `0001_init.sql` and `0001_initial.sql` files are alternate
  baselines. The runner applies one and records the other as skipped; it never
  executes both.
- `0003_reconcile_merged_baselines.sql` brings either baseline to the Prisma
  schema, including the user visibility type, password hash, blocked status,
  and post-author relation.
- The runner records a migration only after its SQL succeeds. Re-running after
  a failure retries the pending migration.

## Verify

- `pnpm test:integration -- tests/integration/migrations.test.ts` verifies a
  fresh database applies one baseline and reaches the reconciled schema.
- Start `pnpm dev` and confirm the db-server reports PostgreSQL ready after
  pending migrations complete.

## Key ADRs

None.
