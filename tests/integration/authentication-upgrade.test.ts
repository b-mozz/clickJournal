import { expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createRequire } from "node:module";

const requireFromDb = createRequire(
  resolve(process.cwd(), "packages/db/package.json")
);

const { PGlite } = requireFromDb("@electric-sql/pglite");

it("preserves existing records during the authentication upgrade", async () => {
  const db = new PGlite("memory://");

  const migrationsDir = resolve(
    process.cwd(),
    "packages/db/prisma/migrations"
  );

  async function applyFile(name: string) {
    const sql = await readFile(
      resolve(migrationsDir, name),
      "utf-8"
    );

    await db.exec(sql);
  }

  try {
    // Recreate the database before authentication.
    await applyFile("0001_init.sql");
    await applyFile("0002_friendships.sql");
    await applyFile("0003_reconcile_merged_baselines.sql");

    // Create an existing ClickJournal user.
    await db.exec(`
      INSERT INTO "User" (
        "id",
        "username",
        "email",
        "password_hash",
        "updatedAt"
      )
      VALUES (
        'existing-user',
        'existing-photographer',
        'photographer@test.local',
        '!no-password-set!',
        CURRENT_TIMESTAMP
      );
    `);

    // Create an existing private photograph post.
    await db.exec(`
      INSERT INTO "Post" (
        "id",
        "authorId",
        "caption",
        "photoBlobName",
        "latitude",
        "longitude",
        "visibility",
        "updatedAt"
      )
      VALUES (
        'existing-post',
        'existing-user',
        'My NYC photograph',
        'photos/existing.jpg',
        40.7484,
        -73.9857,
        'PRIVATE',
        CURRENT_TIMESTAMP
      );
    `);

    const usersBefore = await db.query(`
      SELECT * FROM "User"
    `);

    const postsBefore = await db.query(`
      SELECT * FROM "Post"
    `);

    // Apply the new authentication migration.
    await applyFile("0004_authentication.sql");

    const usersAfter = await db.query(`
      SELECT * FROM "User"
    `);

    const postsAfter = await db.query(`
      SELECT * FROM "Post"
    `);

    expect(usersAfter.rows).toHaveLength(1);

    expect(usersAfter.rows[0]).toMatchObject(
      usersBefore.rows[0] as object
    );

    expect(postsAfter.rows).toEqual(postsBefore.rows);

    // Verify an OAuth account can reference an existing user.
    await db.exec(`
      INSERT INTO "Account" (
        "id",
        "userId",
        "type",
        "provider",
        "providerAccountId"
      )
      VALUES (
        'test-account',
        'existing-user',
        'oauth',
        'github',
        'test-github-id'
      );
    `);

    // Verify a database-backed session can be created.
    await db.exec(`
      INSERT INTO "Session" (
        "id",
        "sessionToken",
        "userId",
        "expires"
      )
      VALUES (
        'test-session',
        'test-session-token',
        'existing-user',
        CURRENT_TIMESTAMP + INTERVAL '1 day'
      );
    `);

    const accounts = await db.query(`
      SELECT "userId", "provider" FROM "Account"
    `);

    const sessions = await db.query(`
      SELECT "userId" FROM "Session"
    `);

    expect(accounts.rows).toEqual([
      {
        userId: "existing-user",
        provider: "github",
      },
    ]);

    expect(sessions.rows).toEqual([
      {
        userId: "existing-user",
      },
    ]);
  } finally {
    await db.close();
  }
}, 30000);