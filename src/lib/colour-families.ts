import { unstable_cache } from 'next/cache';
import { getPaintings } from '@/app/actions';
import { getArtworkPalette } from '@/lib/artwork-palette';

// Colour families a visitor can browse by, matched against each painting's own palette.
export const colourFamilies = {
    rossi: { label: 'rossi', name: 'Rossi', swatch: '#c81d17', hues: [[345, 360], [0, 15]] },
    arancio: { label: 'arancio', name: 'Arancio', swatch: '#ef6a1d', hues: [[15, 40]] },
    gialli: { label: 'gialli', name: 'Gialli', swatch: '#f2c81f', hues: [[40, 68]] },
    verdi: { label: 'verdi', name: 'Verdi', swatch: '#2f9a4c', hues: [[68, 170]] },
    blu: { label: 'blu e azzurri', name: 'Blu', swatch: '#1f5fbf', hues: [[170, 250]] },
    viola: { label: 'viola e rosa', name: 'Viola', swatch: '#7a3fa0', hues: [[250, 345]] },
} as const;

export type ColourFamily = keyof typeof colourFamilies;
export const MIN_FAMILY_WORKS = 3;

export function hexToHsl(hex: string) {
    const [r, g, b] = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), lightness = (max + min) / 2, delta = max - min;
    if (!delta) return { hue: 0, saturation: 0, lightness };
    const saturation = delta / (1 - Math.abs(2 * lightness - 1));
    const sector = max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
    return { hue: sector * 60, saturation, lightness };
}

// A painting belongs to the family of its dominant colour (the first vivid one in its palette).
export function familiesOf(colors: string[]) {
    const found = new Set<ColourFamily>();
    for (const color of colors) {
        if (found.size) break;
        const { hue, saturation, lightness } = hexToHsl(color);
        if (saturation < .3 || lightness < .15 || lightness > .88) continue;
        for (const [family, { hues }] of Object.entries(colourFamilies) as [ColourFamily, typeof colourFamilies[ColourFamily]][]) {
            if (hues.some(([from, to]) => hue >= from && hue < to)) found.add(family);
        }
    }
    return [...found];
}

export const getColourIndex = unstable_cache(
    async () => {
        const { data } = await getPaintings(1, 1000);
        const entries: { painting: typeof data[number]; families: ColourFamily[] }[] = [];
        for (let index = 0; index < data.length; index += 6) {
            const batch = data.slice(index, index + 6);
            const palettes = await Promise.all(batch.map(painting => getArtworkPalette(painting.imageUrl)));
            batch.forEach((painting, offset) => entries.push({ painting, families: familiesOf(palettes[offset]?.colors ?? []) }));
        }
        return entries;
    },
    ['colour-index-v2'],
    { tags: ['paintings'] },
);

export async function getColourFamilyCounts() {
    const index = await getColourIndex();
    return Object.fromEntries((Object.keys(colourFamilies) as ColourFamily[])
        .map(family => [family, index.filter(entry => entry.families.includes(family)).length])) as Record<ColourFamily, number>;
}

export function colourPath(family: ColourFamily) {
    return `/opere/colore/${family}`;
}
