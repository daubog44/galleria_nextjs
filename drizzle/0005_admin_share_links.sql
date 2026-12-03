-- Secret links that open the back office (or one section of it) without the password.
-- Only a SHA-256 hash of each token is stored; the link itself is shown once, when it is created.
CREATE TABLE IF NOT EXISTS "admin_share_links" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "label" text NOT NULL,
    "scope" text NOT NULL CHECK ("scope" IN ('all', 'paintings', 'biography', 'reviews', 'press', 'aspetto', 'settings')),
    "token_hash" text NOT NULL UNIQUE,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "revoked_at" timestamp with time zone,
    "last_used_at" timestamp with time zone
);
