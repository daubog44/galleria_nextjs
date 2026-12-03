import { colourFamilies, getColourIndex, MIN_FAMILY_WORKS, type ColourFamily } from '@/lib/colour-families';
import { type GalleryPage } from '@/lib/gallery-page';
import { withPalettes } from '@/lib/gallery-palette';

const headers = { 'X-Robots-Tag': 'noindex' };

// Generated at build time with the colour pages, so the filter answers at once even right after a deploy.
export const dynamic = 'force-static';
// Back-office saves refresh it at once (tag "paintings"); the daily pass is only a safety net, so the
// database is not woken every hour just because a crawler asked.
export const revalidate = 86400;

export async function generateStaticParams() {
    const index = await getColourIndex().catch(() => []);
    return (Object.keys(colourFamilies) as ColourFamily[])
        .filter(family => index.filter(entry => entry.families.includes(family)).length >= MIN_FAMILY_WORKS)
        .map(colore => ({ colore }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ colore: string }> }) {
    const { colore } = await params;
    if (!(colore in colourFamilies)) return Response.json({ error: 'Colore non valido.' }, { status: 404, headers });
    const index = await getColourIndex();
    const result: GalleryPage = {
        data: await withPalettes(index.filter(entry => entry.families.includes(colore as ColourFamily)).map(entry => entry.painting)),
        hasMore: false,
    };
    return Response.json(result, { headers });
}
