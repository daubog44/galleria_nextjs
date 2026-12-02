import { unstable_cache } from 'next/cache';
import sharp from 'sharp';
import { readSiteFile, siteFileKey } from '@/lib/site-files';
import { cachedJson } from '@/lib/blob-cache';

export type ArtworkPalette = { colors: string[]; ground: string; blur?: string };

const hex = (r: number, g: number, b: number) => '#' + [r, g, b].map(value => Math.round(value).toString(16).padStart(2, '0')).join('');

function hueOf(r: number, g: number, b: number) {
    const max = Math.max(r, g, b), delta = max - Math.min(r, g, b);
    if (!delta) return 0;
    const sector = max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
    return sector * 60;
}

// The painting's own colours: the most present saturated hues, plus its average ground.
export function paletteFromPixels(data: Buffer, channels: number): ArtworkPalette | null {
    const buckets = new Map<number, { r: number; g: number; b: number; weight: number }>();
    let total = { r: 0, g: 0, b: 0, n: 0 };
    for (let index = 0; index + 2 < data.length; index += channels) {
        const r = data[index], g = data[index + 1], b = data[index + 2];
        total = { r: total.r + r, g: total.g + g, b: total.b + b, n: total.n + 1 };
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const saturation = max ? (max - min) / max : 0;
        if (saturation < .35 || max < 60) continue;
        const key = Math.floor(hueOf(r, g, b) / 30) % 12;
        const bucket = buckets.get(key) || { r: 0, g: 0, b: 0, weight: 0 };
        const weight = saturation * max / 255;
        buckets.set(key, { r: bucket.r + r * weight, g: bucket.g + g * weight, b: bucket.b + b * weight, weight: bucket.weight + weight });
    }
    if (!total.n) return null;
    const ranked = [...buckets.entries()].sort((a, b) => b[1].weight - a[1].weight);
    const colors: string[] = [];
    const hues: number[] = [];
    for (const [, bucket] of ranked) {
        const [r, g, b] = [bucket.r / bucket.weight, bucket.g / bucket.weight, bucket.b / bucket.weight];
        const hue = hueOf(r, g, b);
        // Skip near-identical hues, so the band shows distinct colours.
        if (hues.some(other => Math.min(Math.abs(other - hue), 360 - Math.abs(other - hue)) < 24)) continue;
        hues.push(hue);
        colors.push(hex(r, g, b));
        if (colors.length === 4) break;
    }
    return colors.length ? { colors, ground: hex(total.r / total.n, total.g / total.n, total.b / total.n) } : null;
}

export const getArtworkPalette = unstable_cache(
    async (imageUrl: string): Promise<ArtworkPalette | null> => {
        const key = siteFileKey(imageUrl);
        if (!key) return null;
        // Computed once per image and kept in Blobs: builds no longer read every photo from the database.
        return cachedJson(`palette-v2/${key}`, async () => {
            try {
                const file = await readSiteFile(key);
                if (!file) return null;
                const image = sharp(file).rotate();
                const [{ data, info }, tiny] = await Promise.all([
                    image.clone().resize(48, 48, { fit: 'inside' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }),
                    // A tiny version of the painting, shown blurred while the real photo loads.
                    image.clone().resize(16, 16, { fit: 'inside' }).webp({ quality: 45 }).toBuffer(),
                ]);
                const palette = paletteFromPixels(data, info.channels);
                return palette ? { ...palette, blur: `data:image/webp;base64,${tiny.toString('base64')}` } : null;
            } catch {
                return null;
            }
        });
    },
    ['artwork-palette-v2'],
    { tags: ['paintings'] },
);
