import { getPaintingCount, getPaintings } from '@/app/actions';
import { type GalleryPage } from '@/lib/gallery-page';
import { withPalettes } from '@/lib/gallery-palette';
import { GALLERY_PAGE_SIZE } from '@/lib/public-paths';

const headers = { 'X-Robots-Tag': 'noindex' };

// Every "load more" page is generated at build time and served from the CDN, colours included.
export const dynamic = 'force-static';
// Back-office saves refresh it at once (tag "paintings"); the daily pass is only a safety net, so the
// database is not woken every hour just because a crawler asked.
export const revalidate = 86400;

export async function generateStaticParams() {
    const total = await getPaintingCount().catch(() => 0);
    const pages = Math.ceil(total / GALLERY_PAGE_SIZE);
    return Array.from({ length: Math.max(0, pages - 1) }, (_, index) => ({ page: String(index + 2) }));
}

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
