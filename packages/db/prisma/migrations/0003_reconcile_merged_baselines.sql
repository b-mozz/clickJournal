-- Reconcile schema differences between the independently-created initial migrations.

ALTER TYPE "FriendshipStatus" ADD VALUE IF NOT EXISTS 'BLOCKED';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'User'
      AND column_name = 'isPublic'
      AND data_type = 'boolean'
  ) THEN
    ALTER TABLE "User" ALTER COLUMN "isPublic" DROP DEFAULT;
    ALTER TABLE "User"
      ALTER COLUMN "isPublic" TYPE "PostVisibility"
      USING CASE
        WHEN "isPublic" THEN 'PUBLIC'::"PostVisibility"
        ELSE 'PRIVATE'::"PostVisibility"
      END;
    ALTER TABLE "User" ALTER COLUMN "isPublic" SET DEFAULT 'PRIVATE';
  END IF;
END
$$;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "password_hash" TEXT;
UPDATE "User"
SET "password_hash" = '!no-password-set!'
WHERE "password_hash" IS NULL;
ALTER TABLE "User" ALTER COLUMN "password_hash" SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'Post_authorId_fkey'
      AND conrelid = '"Post"'::regclass
  ) THEN
    ALTER TABLE "Post"
      ADD CONSTRAINT "Post_authorId_fkey"
      FOREIGN KEY ("authorId") REFERENCES "User"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END
$$;
