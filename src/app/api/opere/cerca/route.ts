import { getPaintings } from '@/app/actions';
import { terms } from '@/lib/search-terms';
import { type GalleryPage } from '@/lib/gallery-page';
import { withPalettes } from '@/lib/gallery-palette';
import { searchPaintings } from '@/lib/painting-search';

// Free-text search for the gallery ("cilindri", "blu", "figura"): cached data only, CDN-cached per query.
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const query = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 80);
    const words = terms(query);
    const headers = {
        'X-Robots-Tag': 'noindex',
        'Cache-Control': 'public, max-age=300',
        'Netlify-CDN-Cache-Control': 'public, max-age=600, stale-while-revalidate=86400',
        // Saving an artwork purges this tag, so results never show a removed or renamed work.
        'Netlify-Cache-Tag': 'paintings',
        'Netlify-Vary': 'query=q',
    };
    if (!words.length) return Response.json({ data: [], hasMore: false } satisfies GalleryPage, { headers });
    const { data } = await getPaintings(1, 1000);
    // Every word must match somewhere, so "cilindri blu" narrows instead of widening.
    const found = searchPaintings(data, query);
    return Response.json({ data: await withPalettes(found), hasMore: false } satisfies GalleryPage, { headers });
}
