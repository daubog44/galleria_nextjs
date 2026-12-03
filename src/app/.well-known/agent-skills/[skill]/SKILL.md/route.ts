import { skills } from '@/lib/agent-skills';

export const dynamic = 'force-static';

export function generateStaticParams() {
    return Object.keys(skills).map(skill => ({ skill }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ skill: string }> }) {
    const { skill } = await params;
    if (!Object.hasOwn(skills, skill)) return new Response('Not found', { status: 404 });
    return new Response(skills[skill as keyof typeof skills].body(), {
        headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=3600' },
    });
}
