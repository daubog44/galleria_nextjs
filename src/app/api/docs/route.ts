import { apiPaths } from '@/lib/public-api';
import { absoluteUrl, SITE_NAME } from '@/lib/seo';

export const dynamic = 'force-static';

export function GET() {
    const base = absoluteUrl('/').replace(/\/$/, '');
    const body = `# ${SITE_NAME}: API delle opere

API pubblica in sola lettura, senza chiavi. Risponde in JSON ed è servita dalla cache del CDN.

- Specifica OpenAPI 3.1: ${base}${apiPaths.openapi}
- Catalogo RFC 9727: ${base}${apiPaths.catalog}
- Stato: ${base}${apiPaths.health}

## Endpoint

- \`GET /api/opere/{page}\`: pagine della galleria dalla 2 in poi (la prima è la home). Risposta: \`{ data: Opera[], hasMore: boolean }\`.
- \`GET /api/opere/colore/{colore}\`: opere per colore dominante (rossi, arancio, gialli, verdi, blu, viola).
- \`GET /api/opere/formato/{formato}\`: opere per formato (verticali, orizzontali, quadrati).

Ogni opera ha \`id\`, \`title\`, \`slug\` (scheda su ${base}/opera/{slug}), \`imageUrl\`, \`imageSize\`, \`acquisitionStatus\`, \`sold\` e \`palette\`.

Per il catalogo completo in testo: ${base}/llms-full.txt. Per acquistare un’opera si scrive all’artista dalla scheda.
`;
    return new Response(body, { headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
