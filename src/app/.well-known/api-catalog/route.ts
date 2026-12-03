import { apiPaths } from '@/lib/public-api';
import { absoluteUrl } from '@/lib/seo';

// RFC 9727 API catalog, for agents that discover APIs automatically.
export const dynamic = 'force-static';

export function GET() {
    const linkset = [{
        anchor: absoluteUrl('/api/opere'),
        'service-desc': [{ href: absoluteUrl(apiPaths.openapi), type: 'application/vnd.oai.openapi+json;version=3.1' }],
        'service-doc': [{ href: absoluteUrl(apiPaths.docs), type: 'text/markdown' }],
        status: [{ href: absoluteUrl(apiPaths.health), type: 'application/health+json' }],
    }];
    return new Response(JSON.stringify({ linkset }, null, 2), {
        headers: {
            'Content-Type': 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
            'Cache-Control': 'public, max-age=3600',
            'Access-Control-Allow-Origin': '*',
        },
    });
}

export function HEAD() {
    return new Response(null, { headers: { 'Content-Type': 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"' } });
}
