import { expect, it } from 'vitest';
import { adminSearchText, adminSelection, searchPaintings } from './painting-search';

const work = (id: number, title: string, extra: Partial<{ description: string; medium: string; year: number; slug: string; width: number; height: number; sold: boolean; acquisitionStatus: string }> = {}) => ({
    id, title, width: extra.width ?? null, height: extra.height ?? null, sold: extra.sold ?? null, acquisitionStatus: extra.acquisitionStatus ?? null, seoTitle: null, seoAltText: null, seoDescription: null, description: extra.description ?? null,
    medium: extra.medium ?? null, support: null, year: extra.year ?? null, slug: extra.slug ?? null,
});
const works = [
    work(101, 'Vortice', { description: 'Cilindri rossi su fondo blu', year: 2019 }),
    work(102, 'Cilindri', { medium: 'olio', year: 2021, slug: 'contenitori-gialli', width: 40, height: 30, acquisitionStatus: 'available' }),
    work(103, 'Figura', { description: 'Una figura in piedi', sold: true }),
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

it('combines the quick filters with the search and counts each filter', () => {
    const all = adminSelection(works, {});
    expect(all.works).toHaveLength(3);
    expect(Object.fromEntries(all.options.map(option => [option.key, option.count]))).toMatchObject({ 'senza-misure': 2, disponibili: 1, venduti: 1, 'da-confermare': 1 });
    expect(adminSelection(works, { filtro: 'senza-misure' }).works.map(w => w.id)).toEqual([101, 103]);
    expect(adminSelection(works, { filtro: 'senza-misure', cerca: 'figura' }).works.map(w => w.id)).toEqual([103]);
    expect(adminSelection(works, { filtro: 'sconosciuto' }).filter).toBeUndefined();
});
