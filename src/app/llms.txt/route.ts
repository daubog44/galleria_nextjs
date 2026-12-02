import { getSettings } from '@/app/actions';
import { absoluteUrl, ARTIST_NAME, publicContactEmail, SITE_NAME } from '@/lib/seo';

export const dynamic = 'force-static';

export async function GET() {
    const email = publicContactEmail((await getSettings()).email);
    return new Response(`# ${SITE_NAME}

> Galleria d’arte online di Gianmario Ferrari, in arte Gianmi, pittore di Borghetto Lodigiano, in provincia di Lodi.
${email ? `\nEmail pubblica per informazioni sulle opere: ${email}\n` : ''}

## Pagine pubbliche

- [Galleria delle opere](${absoluteUrl('/')}): collezione di dipinti con schede, immagini e disponibilità.
- [Indice dei dipinti per titolo](${absoluteUrl('/opere')}): collegamenti a tutte le schede delle opere pubblicate.
- [Gianmi e il Lodigiano](${absoluteUrl('/#lodigiano')}): il legame tra l’artista e il territorio.
- [Biografia di ${ARTIST_NAME}](${absoluteUrl('/biografia')}): percorso artistico e biografia.
- [Dicono di me](${absoluteUrl('/stile')}): recensioni e articoli dedicati all'artista.
- [Rassegna stampa](${absoluteUrl('/stile#rassegna-stampa')}): fonti esterne sulle mostre e sulla pittura di Gianmi.
- [Contatti](${absoluteUrl('/contatti')}): recapiti pubblici e link ufficiali.
- [Acquistare i dipinti ermetici di Gianmi](${absoluteUrl('/acquista-quadri')}): opere, disponibilità su richiesta e visite in studio a Borghetto Lodigiano.
- [Catalogo e press kit PDF](${absoluteUrl('/catalogo.pdf')}): biografia, selezione di opere e recapiti dell’artista.
- [Sitemap XML](${absoluteUrl('/sitemap.xml')}): elenco delle opere, delle recensioni e delle pagine pubbliche.
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
