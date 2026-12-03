import { aiContentHeaders } from '@/lib/ai-content';
import { catalogueMarkdown, markdownTokens } from '@/lib/page-markdown';

// The whole gallery as one Markdown file for AI assistants: every artwork with its facts, the biography
// and the press. Regenerated from the same data as the pages, so back-office changes show up here too.
export const dynamic = 'force-dynamic';

export async function GET() {
    const body = await catalogueMarkdown();
    return new Response(body, { headers: { ...aiContentHeaders, 'x-markdown-tokens': markdownTokens(body) } });
}
