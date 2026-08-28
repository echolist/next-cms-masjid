/*
  Warnings:

  - Changed the type of `value` on the `SiteSetting` table. No cast exists, so we
    migrate legacy string values into JSON strings before switching the column type.

*/
-- AlterTable: add new columns first
ALTER TABLE "SiteSetting" ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Migrate legacy text values into JSON strings (value_json is JSONB, old value is TEXT)
ALTER TABLE "SiteSetting" ADD COLUMN "value_new" JSONB NOT NULL DEFAULT '{}'::jsonb;
UPDATE "SiteSetting" SET "value_new" = to_jsonb("value"::text);
ALTER TABLE "SiteSetting" DROP COLUMN "value";
ALTER TABLE "SiteSetting" RENAME COLUMN "value_new" TO "value";
