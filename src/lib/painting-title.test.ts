import { expect, it } from 'vitest';
import { paintingDisplayTitle, paintingSearchTitle } from './painting-title';

it('keeps catalog titles and discards biography headings on artwork pages', () => {
    const painting = { id: 189, title: '  Titolo dell’artista  ', seoTitle: 'Gianmi | Biografia del pittore' };

    expect(paintingDisplayTitle(painting)).toBe('Titolo dell’artista');
    expect(paintingSearchTitle(painting)).toBe('Titolo dell’artista | Galleria Gianmi');
    expect(paintingDisplayTitle({ ...painting, title: null })).toBe('Due figure tra i cubi azzurri');
});

it('preserves useful SEO titles and names future untitled works individually', () => {
    const painting = { id: 300, title: null, seoTitle: null };

    expect(paintingDisplayTitle(painting)).toBe('Opera di Gianmi n. 300');
    expect(paintingSearchTitle({ ...painting, seoTitle: 'Studio di colore' })).toBe('Studio di colore');
});
