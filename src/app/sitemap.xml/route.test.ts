import { afterEach, expect, it, vi } from 'vitest';
import { GET } from './route';

const { from } = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock('@/db', () => ({ db: { select: () => ({ from }) } }));

afterEach(() => {
    vi.unstubAllEnvs();
    from.mockReset();
});

it('lists canonical URLs and preserves image query strings in valid XML', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://gallery.example');
    from.mockResolvedValueOnce([
        { id: 8, slug: 'dipinto-blu', image: '/paintings/blu.jpg' },
        { id: 9, slug: null, image: '/paintings/verde.jpg' },
        { id: 10, slug: 'dipinto-rosso', image: 'https://[' },
        ...Array.from({ length: 10 }, (_, index) => ({ id: 11 + index, slug: null, image: null })),
    ]).mockResolvedValueOnce([
        { slug: 'opere-recenti', image: '/_next/image?url=%2Fcover.jpg&w=1920&q=75' },
        { slug: null, image: null },
    ]);

    const response = await GET();
    const parser = new DOMParser();
    const sitemap = parser.parseFromString(await response.text(), 'application/xml');

    expect(sitemap.querySelector('parsererror')).toBeNull();
    expect([...sitemap.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9', 'loc')]
        .map(node => node.textContent)).toEqual([
        'https://gallery.example/', 'https://gallery.example/biografia', 'https://gallery.example/stile',
        'https://gallery.example/contatti', 'https://gallery.example/acquista-quadri',
        'https://gallery.example/privacy', 'https://gallery.example/cookie-policy',
        'https://gallery.example/opere', 'https://gallery.example/opere/2',
        'https://gallery.example/opera/dipinto-blu', 'https://gallery.example/opera/9', 'https://gallery.example/opera/dipinto-rosso',
        ...Array.from({ length: 10 }, (_, index) => `https://gallery.example/opera/${11 + index}`),
        'https://gallery.example/stile/opere-recenti',
    ]);
    expect([...sitemap.getElementsByTagNameNS('http://www.google.com/schemas/sitemap-image/1.1', 'loc')]
        .map(node => node.textContent)).toEqual([
        'https://gallery.example/paintings/blu.jpg', 'https://gallery.example/paintings/verde.jpg',
        'https://gallery.example/_next/image?url=%2Fcover.jpg&w=1920&q=75',
    ]);
});
