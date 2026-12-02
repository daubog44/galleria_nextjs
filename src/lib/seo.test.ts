import { expect, it, vi } from 'vitest';
import { configuredPaintingDescription, paintingDescription } from './seo';

vi.mock('@/db', () => ({ db: {} }));

it('keeps biography excerpts out of artwork descriptions and uses the available artwork copy', () => {
    const seoDescription = 'Scopri la biografia di Gianmario Ferrari, pittore di Borghetto Lodigiano.';
    const legacy = { description: null, seoAltText: null, seoDescription };
    expect(paintingDescription(legacy)).toBeUndefined();
    expect(paintingDescription({ ...legacy, seoAltText: 'Cilindri azzurri su fondo blu.' })).toBe('Cilindri azzurri su fondo blu.');
    expect(configuredPaintingDescription("Scopri la vita e l'evoluzione di Gianmario Ferrari.")).toBeUndefined();
    expect(configuredPaintingDescription(' Una figura verde su fondo scuro. ')).toBe('Una figura verde su fondo scuro.');
});
