import { getPaintings, getSettings } from '@/app/actions';
import { aiContentHeaders, getBiographyMarkdown } from '@/lib/ai-content';
import { artworkMeasurements, artworkStatus, artworkStatusLabels, formatArtworkMeasurements, publicPrice } from '@/lib/painting-commerce';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { getPublishedPress } from '@/lib/press-sources';
import { paintingPath } from '@/lib/public-paths';
import { absoluteUrl, ARTIST_NAME, paintingDescription, publicContactEmail, SITE_NAME } from '@/lib/seo';

// The whole gallery as one Markdown file for AI assistants: every artwork with its facts, the biography
// and the press. Regenerated from the same data as the pages, so back-office changes show up here too.
export const dynamic = 'force-dynamic';

const line = (text: string) => text.replace(/\s+/g, ' ').trim();

export async function GET() {
    const [{ data: works }, settings, biography, press] = await Promise.all([
        getPaintings(1, 1000), getSettings(), getBiographyMarkdown(), getPublishedPress().catch(() => []),
    ]);
    const email = publicContactEmail(settings.email);
    const available = works.filter(work => artworkStatus(work) === 'available').length;

    const artworks = works.map(work => {
        const status = artworkStatus(work);
        const dimensions = artworkMeasurements(work.width, work.height);
        const facts = [
            `Stato: ${artworkStatusLabels[status]}`,
            status !== 'sold' && status !== 'private_collection' ? publicPrice(work).label : null,
            dimensions ? `Misure: ${formatArtworkMeasurements(dimensions)}` : null,
            work.year ? `Anno: ${work.year}` : null,
            work.medium ? `Tecnica: ${line(work.medium)}` : null,
            work.support ? `Supporto: ${line(work.support)}` : null,
        ].filter(Boolean).join(' · ');
        const description = paintingDescription(work);
        return `### [${paintingDisplayTitle(work)}](${absoluteUrl(paintingPath(work))})\n\n${facts}${description ? `\n\n${line(description)}` : ''}`;
    }).join('\n\n');

    const pressList = press.map(entry =>
        `- [${line(entry.title)}](${entry.url}), ${line(entry.publication)}${entry.year ? `, ${entry.year}` : ''}: ${line(entry.description)}`).join('\n');

    const body = `# ${SITE_NAME}

> Galleria d’arte online di ${ARTIST_NAME}, in arte Gianmi, pittore di Borghetto Lodigiano (Lodi). ${works.length} opere pubblicate${available ? `, ${available} disponibili` : ''}. Le opere si acquistano in trattativa diretta con l’artista${email ? `: ${email}` : ''}.

- Galleria: ${absoluteUrl('/')}
- Acquistare un quadro: ${absoluteUrl('/acquista-quadri')}
- Biografia: ${absoluteUrl('/biografia')}
- Contatti: ${absoluteUrl('/contatti')}

## Opere

${artworks}

## Biografia

${biography.trim() || `Vedi ${absoluteUrl('/biografia')}.`}
${pressList ? `\n## Rassegna stampa\n\n${pressList}\n` : ''}`;

    return new Response(body, { headers: aiContentHeaders });
}
