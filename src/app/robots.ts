import { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/utils';

export default function robots(): MetadataRoute.Robots {
    if (process.env.GALLERY_PREVIEW === '1') return { rules: { userAgent: '*', disallow: '/' } };
    const baseUrl = getSiteUrl();

    return {
        rules: [
            // General search crawlers can see the admin pages' noindex directive.
            { userAgent: '*', allow: '/' },
            {
                userAgent: ['OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot', 'GPTBot', 'ClaudeBot'],
                allow: '/',
                disallow: ['/admin$', '/admin/'],
            },
        ],
        sitemap: `${baseUrl}/sitemap.xml`,
    };
}
