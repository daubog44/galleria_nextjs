import { unstable_cache } from 'next/cache';

// Headers for the Markdown read by AI crawlers. Repeated crawls are answered by the CDN and never reach
// the database; a save in the back office purges the same tags as the pages, so the next read is current.
export const aiContentHeaders = {
    'Content-Type': 'text/markdown; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
    'Netlify-CDN-Cache-Control': 'public, durable, max-age=300, stale-while-revalidate=86400',
    'Netlify-Cache-Tag': 'paintings, settings, biography, press, style, seo, external-links',
};

export const getBiographyMarkdown = unstable_cache(
    async () => (await import('@/lib/sitedata')).getBiographyContent().catch(() => ''),
    ['biography-markdown'],
    { tags: ['biography'] },
);
