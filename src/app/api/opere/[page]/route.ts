import { getPaintings } from '@/app/actions';
import { type GalleryPage } from '@/lib/gallery-page';
import { withPalettes } from '@/lib/gallery-palette';
import { GALLERY_PAGE_SIZE } from '@/lib/public-paths';

const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

export async function GET(_request: Request, { params }: { params: Promise<{ page: string }> }) {
    const { page: value } = await params;
    const page = Number(value);
    if (!/^\d{1,6}$/.test(value) || page < 2 || page > 100_000 || String(page) !== value) {
        return Response.json({ error: 'Pagina non valida.' }, { status: 404, headers });
    }

    const { data, hasMore, error } = await getPaintings(page, GALLERY_PAGE_SIZE);
    if (error) return Response.json({ error: 'Catalogo non disponibile.' }, { status: 503, headers });

    const result: GalleryPage = {
        data: await withPalettes(data),
        hasMore,
    };
    return Response.json(result, { headers });
}
