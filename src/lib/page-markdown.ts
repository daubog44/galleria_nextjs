import { getPaintings } from '@/app/actions';
import { getBiographyMarkdown } from '@/lib/ai-content';
import { artworkMeasurements, artworkStatus, artworkStatusLabels, formatArtworkMeasurements, publicPrice } from '@/lib/painting-commerce';
import { getPublicPainting } from '@/lib/painting-seo';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { getPublishedPress } from '@/lib/press-sources';
import { paintingPath } from '@/lib/public-paths';
import { absoluteUrl, ARTIST_NAME, paintingDescription, SITE_NAME } from '@/lib/seo';
import { getStudioContact } from '@/lib/studio-contact';

// Markdown versions of the public pages, for AI agents (Accept: text/markdown, llms-full.txt, search).
// Built from the same tagged caches as the HTML, so back-office saves reach them too.

type Work = Awaited<ReturnType<typeof getPaintings>>['data'][number];

export const searchEndpoint = '/.well-known/search?q={query}';
const agentFrontMatter = `---
agent:
  instructions: "Usa questa ricerca per trovare opere, biografia e rassegna stampa con parole chiave o domande, invece di leggere le pagine una per una. Risponde in Markdown."
  endpoint: "${absoluteUrl('/.well-known/search')}?q={query}"
  method: "GET"
  documentation: "${absoluteUrl('/api/docs')}"
---
`;

const line = (text: string) => text.replace(/\s+/g, ' ').trim();

export function artworkFacts(work: Pick<Work, 'sold' | 'acquisitionStatus' | 'width' | 'height' | 'year' | 'medium' | 'support' | 'price' | 'priceMode'>) {
    const status = artworkStatus(work);
    const dimensions = artworkMeasurements(work.width, work.height);
    return [
        `Stato: ${artworkStatusLabels[status]}`,
        status !== 'sold' && status !== 'private_collection' ? publicPrice(work).label : null,
        dimensions ? `Misure: ${formatArtworkMeasurements(dimensions)}` : null,
        work.year ? `Anno: ${work.year}` : null,
        work.medium ? `Tecnica: ${line(work.medium)}` : null,
        work.support ? `Supporto: ${line(work.support)}` : null,
    ].filter(Boolean).join(' · ');
}

export function artworkEntry(work: Work, heading = '###') {
    const description = paintingDescription(work);
    return `${heading} [${paintingDisplayTitle(work)}](${absoluteUrl(paintingPath(work))})\n\n${artworkFacts(work)}${description ? `\n\n${line(description)}` : ''}`;
}

async function contactLines() {
    const contact = await getStudioContact().catch(() => ({ email: undefined, whatsapp: undefined }));
    return [
        contact.email ? `- Email: ${contact.email}` : null,
        contact.whatsapp ? `- WhatsApp: ${contact.whatsapp}` : null,
        `- Pagina contatti: ${absoluteUrl('/contatti')}`,
    ].filter(Boolean).join('\n');
}

function pressMarkdown(press: Awaited<ReturnType<typeof getPublishedPress>>) {
    return press.map(entry => `- [${line(entry.title)}](${entry.url}), ${line(entry.publication)}${entry.year ? `, ${entry.year}` : ''}: ${line(entry.description)}`).join('\n');
}

export async function catalogueMarkdown() {
    const [{ data: works }, biography, press, contacts] = await Promise.all([
        getPaintings(1, 1000), getBiographyMarkdown(), getPublishedPress().catch(() => []), contactLines(),
    ]);
    const available = works.filter(work => artworkStatus(work) === 'available').length;
    const pressList = pressMarkdown(press);
    return `# ${SITE_NAME}

> Galleria d’arte online di ${ARTIST_NAME}, in arte Gianmi, pittore di Borghetto Lodigiano (Lodi). ${works.length} opere pubblicate${available ? `, ${available} disponibili` : ''}. Le opere si acquistano in trattativa diretta con l’artista.

${contacts}
- Acquistare un quadro: ${absoluteUrl('/acquista-quadri')}
- Biografia: ${absoluteUrl('/biografia')}

## Opere

${works.map(work => artworkEntry(work)).join('\n\n')}

## Biografia

${biography.trim() || `Vedi ${absoluteUrl('/biografia')}.`}
${pressList ? `\n## Rassegna stampa\n\n${pressList}\n` : ''}`;
}

// The Markdown for one public path, or null when the page has no Markdown version.
export async function pageMarkdown(pathname: string): Promise<string | null> {
    const path = pathname.replace(/\/+$/, '') || '/';
    if (path === '/') return agentFrontMatter + await catalogueMarkdown();

    const artwork = path.match(/^\/opera\/([^/]+)$/);
    if (artwork) {
        const work = await getPublicPainting(decodeURIComponent(artwork[1]));
        if (!work) return null;
        const contacts = await contactLines();
        return `${agentFrontMatter}${artworkEntry(work as Work, '#')}\n\nOpera di ${ARTIST_NAME} (Gianmi). Per informazioni o per acquistarla si scrive direttamente all’artista:\n\n${contacts}\n\nFoto: ${absoluteUrl(work.imageUrl)}\nScheda PDF: ${absoluteUrl(paintingPath(work) + '/scheda.pdf')}\n`;
    }

    if (path === '/biografia') {
        const biography = await getBiographyMarkdown();
        return `${agentFrontMatter}# Biografia di ${ARTIST_NAME}\n\n${biography.trim() || 'Biografia non disponibile.'}\n`;
    }

    if (path === '/stile') {
        const press = pressMarkdown(await getPublishedPress().catch(() => []));
        return `${agentFrontMatter}# Dicono di Gianmi\n\nRecensioni, articoli e rassegna stampa su ${ARTIST_NAME}.\n\n## Rassegna stampa\n\n${press || 'Nessun articolo pubblicato.'}\n`;
    }

    if (path === '/contatti') {
        return `${agentFrontMatter}# Contatti\n\n${ARTIST_NAME} (Gianmi), studio a Borghetto Lodigiano (Lodi). Si possono chiedere informazioni sulle opere, la disponibilità e una visita in studio.\n\n${await contactLines()}\n`;
    }

    if (path === '/acquista-quadri') {
        const { data: works } = await getPaintings(1, 1000);
        const available = works.filter(work => artworkStatus(work) === 'available');
        return `${agentFrontMatter}# Acquistare i dipinti di Gianmi

Le opere si acquistano in trattativa diretta con l’artista, senza intermediari. Il prezzo è su richiesta, salvo dove indicato nella scheda. Si può anche visitare lo studio a Borghetto Lodigiano.

${await contactLines()}

## ${available.length ? 'Opere disponibili' : 'Opere'}

${(available.length ? available : works).map(work => artworkEntry(work)).join('\n\n')}
`;
    }

    if (path === '/opere') {
        const { data: works } = await getPaintings(1, 1000);
        return `${agentFrontMatter}# Indice delle opere di Gianmi\n\n${works.map(work => `- [${paintingDisplayTitle(work)}](${absoluteUrl(paintingPath(work))}): ${artworkFacts(work)}`).join('\n')}\n`;
    }
    return null;
}

// A rough token count for the x-markdown-tokens header (about four characters per token).
export function markdownTokens(text: string) {
    return String(Math.ceil(text.length / 4));
}
