import { colourFamilies, getColourIndex, type ColourFamily } from '@/lib/colour-families';
import { galleryPainting, type GalleryPage } from '@/lib/gallery-page';

const headers = { 'Cache-Control': 'public, max-age=300, s-maxage=3600', 'X-Robots-Tag': 'noindex' };

export async function GET(_request: Request, { params }: { params: Promise<{ colore: string }> }) {
    const { colore } = await params;
    if (!(colore in colourFamilies)) return Response.json({ error: 'Colore non valido.' }, { status: 404, headers });
    const index = await getColourIndex();
    const result: GalleryPage = {
        data: index.filter(entry => entry.families.includes(colore as ColourFamily)).map(entry => galleryPainting(entry.painting)),
        hasMore: false,
    };
    return Response.json(result, { headers });
}
