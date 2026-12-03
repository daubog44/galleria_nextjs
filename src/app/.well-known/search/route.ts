import { searchMarkdown } from '@/lib/agent-search';
import { markdownTokens } from '@/lib/page-markdown';

// GET /.well-known/search?q=…: the gallery searched in one request, answered in Markdown.
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const query = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 200);
    if (!query) {
        return new Response('# Ricerca\n\nAggiungi ?q= con le parole da cercare, per esempio ?q=cilindri%20rossi.\n', {
            status: 400, headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Accept-Query': 'q' },
        });
    }
    const body = await searchMarkdown(query);
    return new Response(body, {
        headers: {
            'Content-Type': 'text/markdown; charset=utf-8',
            'Accept-Query': 'q',
            'x-markdown-tokens': markdownTokens(body),
            'Cache-Control': 'public, max-age=300',
            'Netlify-CDN-Cache-Control': 'public, max-age=300, stale-while-revalidate=86400',
            'Netlify-Cache-Tag': 'paintings, biography, press',
            'Netlify-Vary': 'query=q',
            'X-Robots-Tag': 'noindex',
        },
    });
}
