-- English is the default interface language for new accounts.
-- AlterTable
ALTER TABLE "User" ALTER COLUMN "settings" SET DEFAULT '{"dataSaver":true,"preferredQuality":"64k","language":"en","autoPlayNext":true}';


-- Accounts that never finished the welcome questions never chose a language: switch them to English.
UPDATE "User" SET "settings" = jsonb_set("settings", '{language}', '"en"')
WHERE "onboardingCompleted" = false AND "settings"->>'language' = 'am';
