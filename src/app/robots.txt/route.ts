import { getSiteUrl } from '@/lib/utils';

export const dynamic = 'force-static';

// Written by hand because Next's robots metadata cannot express Content Signals (contentsignals.org):
// the gallery may appear in search and in AI answers that cite it, but its paintings are not training data.
const signals = 'Content-Signal: search=yes, ai-input=yes, ai-train=no';

export function GET() {
    const body = process.env.GALLERY_PREVIEW === '1'
        ? 'User-agent: *\nDisallow: /\n'
        : [
            '# Galleria Gianmi',
            '# search: comparire nei risultati di ricerca. ai-input: essere citati nelle risposte AI.',
            '# ai-train: le opere non vanno usate per addestrare modelli.',
            '',
            // General search crawlers can see the admin pages' noindex directive.
            'User-agent: *',
            signals,
            'Allow: /',
            '',
            'User-agent: OAI-SearchBot',
            'User-agent: Claude-SearchBot',
            'User-agent: PerplexityBot',
            'User-agent: GPTBot',
            'User-agent: ClaudeBot',
            signals,
            'Allow: /',
            'Disallow: /admin$',
            'Disallow: /admin/',
            '',
            `Sitemap: ${getSiteUrl()}/sitemap.xml`,
            '',
        ].join('\n');
    return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
