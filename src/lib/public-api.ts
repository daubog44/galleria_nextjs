import { absoluteUrl, SITE_NAME } from '@/lib/seo';

// The public, read-only gallery API, described once for the OpenAPI spec, the docs and the RFC 9727 catalog.
export const apiPaths = {
    catalog: '/.well-known/api-catalog',
    openapi: '/api/openapi.json',
    docs: '/api/docs',
    health: '/api/health',
};

const painting = {
    type: 'object',
    required: ['id', 'imageUrl'],
    properties: {
        id: { type: 'integer' },
        title: { type: ['string', 'null'], description: 'Titolo dato dall’artista, se presente.' },
        seoTitle: { type: ['string', 'null'] },
        seoAltText: { type: ['string', 'null'], description: 'Descrizione visiva dell’opera.' },
        slug: { type: ['string', 'null'], description: 'La scheda è /opera/{slug}.' },
        imageUrl: { type: 'string', description: 'Percorso della foto originale.' },
        imageSize: { type: ['object', 'null'], properties: { width: { type: 'integer' }, height: { type: 'integer' } } },
        sold: { type: 'boolean' },
        acquisitionStatus: { type: ['string', 'null'], enum: ['available', 'private_collection', 'commission', 'unconfirmed', null] },
        palette: { type: 'array', items: { type: 'string', pattern: '^#[0-9a-f]{6}$' }, description: 'Colori principali del quadro.' },
    },
};

const page = {
    description: 'Opere della galleria.',
    content: { 'application/json': { schema: { type: 'object', required: ['data', 'hasMore'], properties: { data: { type: 'array', items: { $ref: '#/components/schemas/Painting' } }, hasMore: { type: 'boolean' } } } } },
};

export function openApiDocument() {
    return {
        openapi: '3.1.0',
        info: {
            title: `${SITE_NAME}: API delle opere`,
            version: '1.0.0',
            description: 'API pubblica in sola lettura con le opere di Gianmario Ferrari (Gianmi). Le risposte sono in cache sul CDN. Per acquistare un’opera si scrive all’artista dalla scheda.',
        },
        servers: [{ url: absoluteUrl('/') .replace(/\/$/, '') }],
        externalDocs: { url: absoluteUrl(apiPaths.docs) },
        paths: {
            '/api/opere/{page}': {
                get: {
                    summary: 'Pagine successive della galleria (dalla 2 in poi; la prima è la home).',
                    parameters: [{ name: 'page', in: 'path', required: true, schema: { type: 'integer', minimum: 2 } }],
                    responses: { 200: page, 404: { description: 'Pagina inesistente.' } },
                },
            },
            '/api/opere/colore/{colore}': {
                get: {
                    summary: 'Opere per colore dominante.',
                    parameters: [{ name: 'colore', in: 'path', required: true, schema: { type: 'string', enum: ['rossi', 'arancio', 'gialli', 'verdi', 'blu', 'viola'] } }],
                    responses: { 200: page, 404: { description: 'Colore sconosciuto o con poche opere.' } },
                },
            },
            '/api/opere/formato/{formato}': {
                get: {
                    summary: 'Opere per formato.',
                    parameters: [{ name: 'formato', in: 'path', required: true, schema: { type: 'string', enum: ['verticali', 'orizzontali', 'quadrati'] } }],
                    responses: { 200: page, 404: { description: 'Formato sconosciuto o con poche opere.' } },
                },
            },
            '/api/health': {
                get: { summary: 'Stato del servizio.', responses: { 200: { description: 'Il sito risponde.', content: { 'application/health+json': { schema: { type: 'object', properties: { status: { type: 'string' } } } } } } } },
            },
        },
        components: { schemas: { Painting: painting } },
    };
}
