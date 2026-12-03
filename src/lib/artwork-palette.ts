import sharp from 'sharp';
import { readSiteFile, siteFileKey } from '@/lib/site-files';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { artworkPalettes } from '@/db/schema';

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

// Palettes live in the artwork_palettes table (about 1.5 KB each). Pages read them all in one small
// query; a photo is read only when its palette is missing, once, and the result is stored. Before this,
// every build rendered ~200 artwork pages that each asked for all 101 palettes in parallel, and the
// cold cache re-read the photos from Neon thousands of times (4-6 GB per build, Dec 2-3 2026).
// The list is read from the database itself, kept 15 minutes per process: a data cache would not see a palette
// stored after it was filled, and every restarted process would then read that photo again. A palette missing
// from an older list is looked up by key before any photo is read, so a longer life only saves database wake-ups.

const ALL_TTL_MS = 15 * 60_000;
let allPalettes: { at: number; value: Promise<Map<string, ArtworkPalette>> } | null = null;
const computing = new Map<string, Promise<ArtworkPalette | null>>();

async function loadAllPalettes() {
    const rows = await db.select({ key: artworkPalettes.key, palette: artworkPalettes.palette }).from(artworkPalettes);
    return rows.map(row => [row.key, row.palette as ArtworkPalette] as const);
}

// One palette straight from the table: another process may have stored it after this one read the list.
async function loadStoredPalette(key: string) {
    const [row] = await db.select({ palette: artworkPalettes.palette }).from(artworkPalettes).where(eq(artworkPalettes.key, key));
    return row?.palette as ArtworkPalette | undefined;
}

// Every stored palette, shared by all concurrent renders of this process.
export function getAllArtworkPalettes() {
    if (!allPalettes || Date.now() - allPalettes.at > ALL_TTL_MS) {
        const entry = {
            at: Date.now(),
            // A failed read is not kept: the next request asks the database again.
            value: loadAllPalettes().then(rows => new Map(rows)).catch(() => {
                if (allPalettes === entry) allPalettes = null;
                return new Map<string, ArtworkPalette>();
            }),
        };
        allPalettes = entry;
    }
    return allPalettes.value;
}

async function computePalette(key: string): Promise<ArtworkPalette | null> {
    try {
        const stored = await loadStoredPalette(key).catch(() => undefined);
        if (stored) {
            (await getAllArtworkPalettes()).set(key, stored);
            return stored.colors.length ? stored : null;
        }
        const file = await readSiteFile(key);
        if (!file) return null;
        const image = sharp(file).rotate();
        const [{ data, info }, tiny] = await Promise.all([
            image.clone().resize(48, 48, { fit: 'inside' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }),
            // A tiny version of the painting, shown blurred while the real photo loads.
            image.clone().resize(16, 16, { fit: 'inside' }).webp({ quality: 45 }).toBuffer(),
        ]);
        const found = paletteFromPixels(data, info.channels);
        // A work without vivid colours (a graphite drawing) is stored too, with no colours, so it is not
        // recomputed at every render; callers receive null for it, as before.
        const palette: ArtworkPalette = { colors: found?.colors ?? [], ground: found?.ground ?? '#808080', blur: `data:image/webp;base64,${tiny.toString('base64')}` };
        await db.insert(artworkPalettes).values({ key, palette }).onConflictDoNothing().catch(() => undefined);
        (await getAllArtworkPalettes()).set(key, palette);
        return found ? palette : null;
    } catch {
        return null;
    }
}

export async function getArtworkPalette(imageUrl: string): Promise<ArtworkPalette | null> {
    const key = siteFileKey(imageUrl);
    if (!key) return null;
    const stored = (await getAllArtworkPalettes()).get(key);
    if (stored) return stored.colors.length ? stored : null;
    // Concurrent requests for the same missing palette share one read of the photo.
    let pending = computing.get(key);
    if (!pending) {
        pending = computePalette(key).finally(() => computing.delete(key));
        computing.set(key, pending);
    }
    return pending;
}

// A replaced or deleted photo loses its stored palette, so the next page computes the new one.
export async function forgetArtworkPalette(key: string) {
    await db.delete(artworkPalettes).where(eq(artworkPalettes.key, key)).catch(() => undefined);
    (await getAllArtworkPalettes()).delete(key);
}
