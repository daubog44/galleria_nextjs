-- Colours and blurred preview of each artwork photo, computed once from the image and kept here,
-- so pages and builds read about 1.5 KB per work instead of the whole photo (see DEPLOYMENT.md).
CREATE TABLE IF NOT EXISTS "artwork_palettes" (
    "key" text PRIMARY KEY,
    "palette" jsonb NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
