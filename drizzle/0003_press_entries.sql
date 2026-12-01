BEGIN;

CREATE TABLE IF NOT EXISTS press_entries (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title text NOT NULL,
    publication text NOT NULL,
    year integer,
    url text NOT NULL UNIQUE,
    description text NOT NULL,
    published boolean NOT NULL DEFAULT false,
    featured boolean NOT NULL DEFAULT false,
    painting_id integer REFERENCES paintings (id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS press_entries_single_featured ON press_entries (featured) WHERE featured;

INSERT INTO press_entries (id, title, publication, year, url, description, published, featured, painting_id)
VALUES
    ('a4d5e607-3e5b-4125-81e0-000000000001', 'Gianmario Ferrari – Oltre il muro', 'Artribune', 2014, 'https://www.artribune.com/mostre-evento-arte/gianmario-ferrari-oltre-il-muro/', 'La personale di Gianmi al Cesaris di Casalpusterlengo, curata da Amedeo Anelli.', true, NOT EXISTS (SELECT 1 FROM press_entries WHERE featured), (SELECT id FROM paintings WHERE slug = 'lenigma-della-soglia')),
    ('a4d5e607-3e5b-4125-81e0-000000000002', 'Gianmario Ferrari, percorsi e attraversamenti', 'forme 70’', 2014, 'https://formesettanta.wordpress.com/2014/03/14/gianmario-ferrari-percorsi-e-attraversamenti/', 'Un approfondimento sulla pittura di Gianmi e sulle figure raccontate nella mostra «Oltre il muro».', true, false, NULL),
    ('a4d5e607-3e5b-4125-81e0-000000000003', 'Per i 50 anni del Cesaris', 'exibart', 2013, 'https://www.exibart.com/evento-arte/per-i-50-anni-del-cesaris/', 'La collettiva del cinquantenario dell’istituto, con Gianmi tra gli artisti esposti.', true, false, NULL),
    ('a4d5e607-3e5b-4125-81e0-000000000004', 'A Fombio: GONG, percorsi di arte contemporanea', 'forme 70’', 2013, 'https://formesettanta.wordpress.com/2013/05/25/a-fombio-gong-percorsi-di-arte-contemporanea/', 'La rassegna di arte contemporanea al Castello di Fombio e il suo percorso nel Lodigiano.', true, false, NULL),
    ('a4d5e607-3e5b-4125-81e0-000000000005', 'Un anno dopo l’altro. Orizzonti d’arte', 'exibart', 2012, 'https://www.exibart.com/evento-arte/un-anno-dopo-laltro-orizzonti-darte/', 'La collettiva di Casalpusterlengo che riunisce artisti attivi nel territorio, tra cui Gianmi.', true, false, NULL)
ON CONFLICT DO NOTHING;

COMMIT;
