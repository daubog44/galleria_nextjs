import { db } from '@/db';
import { paintings, reviews } from '@/db/schema';
import { GALLERY_PAGE_SIZE, paintingPath, reviewPath } from '@/lib/public-paths';
import { absoluteUrl, publicImageUrl } from '@/lib/seo';
import { colourFamilies, colourPath, getColourFamilyCounts, MIN_FAMILY_WORKS, type ColourFamily } from '@/lib/colour-families';

// Back-office saves refresh it at once (tag "paintings"); the daily pass is only a safety net, so the
// database is not woken every hour just because a crawler asked.
export const revalidate = 86400;

function escapeXml(value: string) {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export async function GET() {
    const [allPaintings, allReviews, colourCounts] = await Promise.all([
        db.select({ id: paintings.id, slug: paintings.slug, image: paintings.imageUrl }).from(paintings),
        db.select({ slug: reviews.slug, image: reviews.imageUrl }).from(reviews),
        getColourFamilyCounts().catch(() => null),
    ]);
    const colourPages = colourCounts ? (Object.keys(colourFamilies) as ColourFamily[]).filter(family => colourCounts[family] >= MIN_FAMILY_WORKS) : [];

    const additionalPages = Math.max(0, Math.ceil(allPaintings.length / GALLERY_PAGE_SIZE) - 1);
    const entries = [
        ...['/', '/biografia', '/stile', '/contatti', '/acquista-quadri', '/privacy', '/cookie-policy', '/opere'].map(path => ({ path, image: null })),
        ...Array.from({ length: additionalPages }, (_, index) => ({ path: `/opere/${index + 2}`, image: null })),
        ...colourPages.map(family => ({ path: colourPath(family), image: null })),
        ...allPaintings.map(painting => ({ path: paintingPath(painting), image: painting.image })),
        ...allReviews.flatMap(review => review.slug ? [{ path: reviewPath(review.slug), image: review.image }] : []),
    ];

    const xml = entries.map(({ path, image }) => {
        const location = escapeXml(absoluteUrl(path));
        const imageLocation = publicImageUrl(image);
        const imageXml = imageLocation ? `<image:image><image:loc>${escapeXml(imageLocation)}</image:loc></image:image>` : '';
        return `  <url><loc>${location}</loc>${imageXml}</url>`;
    }).join('\n');

    return new Response(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${xml}\n</urlset>\n`,
        { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
    );
}
