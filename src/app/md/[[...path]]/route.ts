import { aiContentHeaders } from '@/lib/ai-content';
import { markdownTokens, pageMarkdown } from '@/lib/page-markdown';
import { absoluteUrl } from '@/lib/seo';

// Markdown version of a public page. The proxy rewrites here when a request asks for text/markdown,
// so agents read /opera/x as Markdown at the same address browsers see as HTML.
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
    const { path = [] } = await params;
    const pathname = '/' + path.map(encodeURIComponent).join('/');
    const body = await pageMarkdown(pathname);
    if (!body) return new Response('# Pagina non trovata\n', { status: 404, headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
    return new Response(body, {
        headers: {
            ...aiContentHeaders,
            'x-markdown-tokens': markdownTokens(body),
            'Vary': 'Accept',
            'Link': `<${absoluteUrl(pathname)}>; rel="canonical"`,
            'X-Robots-Tag': 'noindex',
        },
    });
}
