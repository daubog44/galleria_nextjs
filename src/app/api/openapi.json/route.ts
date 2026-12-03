import { openApiDocument } from '@/lib/public-api';

export const dynamic = 'force-static';

export function GET() {
    return Response.json(openApiDocument(), {
        headers: { 'Content-Type': 'application/vnd.oai.openapi+json;version=3.1', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=3600' },
    });
}
