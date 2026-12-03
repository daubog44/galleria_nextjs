-- Shared links may also open only "Completa catalogo".
ALTER TABLE "admin_share_links" DROP CONSTRAINT IF EXISTS "admin_share_links_scope_check";
ALTER TABLE "admin_share_links" ADD CONSTRAINT "admin_share_links_scope_check"
    CHECK ("scope" IN ('all', 'paintings', 'catalogo', 'biography', 'reviews', 'press', 'aspetto', 'settings'));
