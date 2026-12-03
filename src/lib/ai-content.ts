import { unstable_cache } from 'next/cache';

// Headers for the Markdown read by AI crawlers. Their data comes from caches tagged like the pages
// (paintings, settings, biography, press), so a save in the back office reaches them within minutes,
// while repeated crawls are answered by the CDN and never reach the database.
export const aiContentHeaders = {
    'Content-Type': 'text/markdown; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
    'Netlify-CDN-Cache-Control': 'public, max-age=300, stale-while-revalidate=86400',
};

export const getBiographyMarkdown = unstable_cache(
    async () => (await import('@/lib/sitedata')).getBiographyContent().catch(() => ''),
    ['biography-markdown'],
    { tags: ['biography'] },
);
