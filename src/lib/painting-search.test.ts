import { expect, it } from 'vitest';
import { adminSearchText, searchPaintings } from './painting-search';

const work = (id: number, title: string, extra: Partial<{ description: string; medium: string; year: number; slug: string }> = {}) => ({
    id, title, seoTitle: null, seoAltText: null, seoDescription: null, description: extra.description ?? null,
    medium: extra.medium ?? null, support: null, year: extra.year ?? null, slug: extra.slug ?? null,
});
const works = [
    work(101, 'Vortice', { description: 'Cilindri rossi su fondo blu', year: 2019 }),
    work(102, 'Cilindri', { medium: 'olio', year: 2021, slug: 'contenitori-gialli' }),
    work(103, 'Figura', { description: 'Una figura in piedi' }),
];

it('finds works the way the gallery does: every word must match, titles first', () => {
    expect(searchPaintings(works, 'cilindri').map(w => w.id)).toEqual([102, 101]);
    expect(searchPaintings(works, 'cilindri blu').map(w => w.id)).toEqual([101]);
    expect(searchPaintings(works, 'rosso').map(w => w.id)).toEqual([101]);
    expect(searchPaintings(works, 'quadri')).toEqual([]);
});

it('lets the back office search by number, year and address too', () => {
    expect(searchPaintings(works, '103', adminSearchText).map(w => w.id)).toEqual([103]);
    expect(searchPaintings(works, '2021', adminSearchText).map(w => w.id)).toEqual([102]);
    expect(searchPaintings(works, 'gialli', adminSearchText).map(w => w.id)).toEqual([102]);
    expect(searchPaintings(works, 'gialli').map(w => w.id)).toEqual([]);
});
