import { expect, it, vi } from 'vitest';
import { configuredPaintingDescription, metaDescription, paintingDescription } from './seo';

vi.mock('@/db', () => ({ db: {} }));

it('keeps biography excerpts out of artwork descriptions and uses the available artwork copy', () => {
    const seoDescription = 'Scopri la biografia di Gianmario Ferrari, pittore di Borghetto Lodigiano.';
    const legacy = { description: null, seoAltText: null, seoDescription };
    expect(paintingDescription(legacy)).toBeUndefined();
    expect(paintingDescription({ ...legacy, seoAltText: 'Cilindri azzurri su fondo blu.' })).toBe('Cilindri azzurri su fondo blu.');
    expect(configuredPaintingDescription("Scopri la vita e l'evoluzione di Gianmario Ferrari.")).toBeUndefined();
    expect(configuredPaintingDescription(' Una figura verde su fondo scuro. ')).toBe('Una figura verde su fondo scuro.');
});

it('keeps meta descriptions within the length search results display', () => {
    const short = 'Dipinto di Gianmario Ferrari.';
    expect(metaDescription(short)).toBe(short);
    const long = 'Dipinto astratto contemporaneo di Gianmario Ferrari con forme cilindriche e cerchi dai colori vivaci (blu, giallo, rosso, verde) delimitati da spesse linee nere. Opera disponibile.';
    const result = metaDescription(long);
    expect(result.length).toBeLessThanOrEqual(156);
    expect(result.endsWith('…')).toBe(true);
    expect(long.startsWith(result.slice(0, -1))).toBe(true);
});
