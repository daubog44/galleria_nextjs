-- How each artwork's price is shown on the public site.
-- NULL or 'reserved': price on request (the internal price stays private).
ALTER TABLE "paintings"
    ADD COLUMN IF NOT EXISTS "price_mode" text;

DO $$ BEGIN
    ALTER TABLE "paintings" ADD CONSTRAINT "paintings_price_mode_check"
        CHECK ("price_mode" IS NULL OR "price_mode" IN ('reserved', 'agree', 'from', 'fixed'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Look and layout of the public site, chosen in "Aspetto del sito".
ALTER TABLE "settings"
    ADD COLUMN IF NOT EXISTS "appearance" jsonb;
