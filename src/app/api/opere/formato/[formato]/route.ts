import { artworkFormats, getFormatIndex, MIN_FORMAT_WORKS, type ArtworkFormat } from '@/lib/artwork-formats';
import { type GalleryPage } from '@/lib/gallery-page';
import { withPalettes } from '@/lib/gallery-palette';

const headers = { 'X-Robots-Tag': 'noindex' };

// Built with the site, like the colour filter, so the answer is immediate.
export const dynamic = 'force-static';
// Back-office saves refresh it at once (tag "paintings"); the daily pass is only a safety net, so the
// database is not woken every hour just because a crawler asked.
export const revalidate = 86400;

export async function generateStaticParams() {
    const index = await getFormatIndex().catch(() => []);
    return (Object.keys(artworkFormats) as ArtworkFormat[])
        .filter(format => index.filter(entry => entry.format === format).length >= MIN_FORMAT_WORKS)
        .map(formato => ({ formato }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ formato: string }> }) {
    const { formato } = await params;
    if (!(formato in artworkFormats)) return Response.json({ error: 'Formato non valido.' }, { status: 404, headers });
    const index = await getFormatIndex();
    const result: GalleryPage = {
        data: await withPalettes(index.filter(entry => entry.format === formato).map(entry => entry.painting)),
        hasMore: false,
    };
    return Response.json(result, { headers });
}
