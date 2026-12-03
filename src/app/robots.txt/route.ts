import { getSiteUrl } from '@/lib/utils';

export const dynamic = 'force-static';

// Written by hand because Next's robots metadata cannot express Content Signals (contentsignals.org).
// Chosen for the widest visibility: search results, AI answers that cite the gallery, and AI models
// that learn who Gianmi is. Set ai-train=no to keep the paintings out of training data.
const signals = 'Content-Signal: search=yes, ai-input=yes, ai-train=yes';

export function GET() {
    const body = process.env.GALLERY_PREVIEW === '1'
        ? 'User-agent: *\nDisallow: /\n'
        : [
            '# Galleria Gianmi',
            '# search: comparire nei risultati di ricerca. ai-input: essere citati nelle risposte AI.',
            '# ai-train: essere conosciuti dai modelli AI.',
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
