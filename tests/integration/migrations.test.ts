
import { beforeAll, expect, it } from "vitest";

type PrismaClient = import("@clickjournal/db").PrismaClient;
let prisma: PrismaClient;

beforeAll(async () => {
  process.env.PGLITE_DATA_DIR = "memory://";
  delete process.env.DATABASE_URL;
  prisma = (await import("@clickjournal/db")).prisma;
}, 30000);

it("skips the duplicate initial baseline and applies the reconciled schema", async () => {
  const applied = await prisma.$queryRaw<Array<{ name: string }>>`
    SELECT name FROM _migrations ORDER BY name
  `;

  expect(applied.map((row) => row.name)).toEqual([
    "0001_init.sql",
    "0001_initial.sql",
    "0002_friendships.sql",
    "0003_reconcile_merged_baselines.sql",
    "0004_authentication.sql",
  ]);

  const columns = await prisma.$queryRaw<
    Array<{ column_name: string; udt_name: string; is_nullable: string }>
  >`
    SELECT column_name, udt_name, is_nullable
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'User'
  `;

  expect(columns).toContainEqual({
    column_name: "isPublic",
    udt_name: "PostVisibility",
    is_nullable: "NO",
  });

  expect(columns).toContainEqual({
    column_name: "password_hash",
    udt_name: "text",
    is_nullable: "NO",
  });
});

it("creates the authentication tables and user profile fields", async () => {
  const tables = await prisma.$queryRaw<
    Array<{ table_name: string }>
  >`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
  `;

  const tableNames = tables.map((row) => row.table_name);

  expect(tableNames).toContain("Account");
  expect(tableNames).toContain("Session");
  expect(tableNames).toContain("VerificationToken");

  const columns = await prisma.$queryRaw<
    Array<{ column_name: string; is_nullable: string }>
  >`
    SELECT column_name, is_nullable
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'User'
  `;

  expect(columns).toContainEqual({
    column_name: "name",
    is_nullable: "YES",
  });

  expect(columns).toContainEqual({
    column_name: "emailVerified",
    is_nullable: "YES",
  });

  expect(columns).toContainEqual({
    column_name: "image",
    is_nullable: "YES",
  });
});