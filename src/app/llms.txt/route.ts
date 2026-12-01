import { absoluteUrl, ARTIST_NAME, SITE_NAME } from '@/lib/seo';

export const dynamic = 'force-static';

export function GET() {
    return new Response(`# ${SITE_NAME}

> Galleria d’arte online di Gianmario Ferrari, in arte Gianmi, pittore di Borghetto Lodigiano, in provincia di Lodi.

## Pagine pubbliche

- [Galleria delle opere](${absoluteUrl('/')}): collezione di dipinti con schede, immagini e disponibilità.
- [Gianmi e il Lodigiano](${absoluteUrl('/#lodigiano')}): il legame tra l’artista e il territorio.
- [Biografia di ${ARTIST_NAME}](${absoluteUrl('/biografia')}): percorso artistico e biografia.
- [Dicono di me](${absoluteUrl('/stile')}): recensioni e articoli dedicati all'artista.
- [Contatti](${absoluteUrl('/contatti')}): recapiti pubblici e link ufficiali.
- [Sitemap XML](${absoluteUrl('/sitemap.xml')}): elenco delle opere, delle recensioni e delle pagine pubbliche.
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
