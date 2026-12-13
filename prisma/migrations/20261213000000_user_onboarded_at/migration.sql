-- First-run guide: users.onboarded_at is set when the guide is finished or
-- skipped. Accounts that already exist started with the old sample project,
-- so they are treated as onboarded and never see the guide.

-- AlterTable
ALTER TABLE "public"."users" ADD COLUMN     "onboarded_at" TIMESTAMP(3);

-- Backfill
UPDATE "public"."users" SET "onboarded_at" = CURRENT_TIMESTAMP;
