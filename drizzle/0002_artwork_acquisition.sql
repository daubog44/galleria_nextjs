ALTER TABLE "paintings"
    ADD COLUMN IF NOT EXISTS "acquisition_status" text,
    ADD COLUMN IF NOT EXISTS "year" integer,
    ADD COLUMN IF NOT EXISTS "medium" text,
    ADD COLUMN IF NOT EXISTS "support" text;
