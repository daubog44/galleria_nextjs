import sharp from 'sharp';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// A stand-in for the artwork_palettes table, shared by every "process" (a fresh import of the module).
const table = new Map<string, unknown>();
const readSiteFile = vi.fn();
const photoUrl = '/sitedata/paintings/cilindri.jpg';

beforeEach(async () => {
    table.clear();
    readSiteFile.mockReset();
    // A small painting with saturated red and blue halves.
    const photo = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#d01010' } })
        .composite([{ input: { create: { width: 4, height: 8, channels: 3, background: '#1030d0' } }, left: 0, top: 0 }])
        .png().toBuffer();
    readSiteFile.mockResolvedValue(photo);

    vi.doMock('drizzle-orm', () => ({ eq: (_column: unknown, value: string) => ({ key: value }) }));
    vi.doMock('@/db/schema', () => ({ artworkPalettes: { key: 'key', palette: 'palette' } }));
    vi.doMock('@/lib/site-files', () => ({
        readSiteFile,
        siteFileKey: (url: string) => url.replace('/sitedata/', ''),
    }));
    vi.doMock('@/db', () => {
        const rows = () => [...table].map(([key, palette]) => ({ key, palette }));
        return {
            db: {
                select: () => ({
                    from: () => Object.assign(Promise.resolve(rows()), {
                        where: async ({ key }: { key: string }) => rows().filter(row => row.key === key),
                    }),
                }),
                insert: () => ({
                    values: ({ key, palette }: { key: string; palette: unknown }) => ({
                        onConflictDoNothing: async () => { if (!table.has(key)) table.set(key, palette); },
                    }),
                }),
                delete: () => ({ where: async ({ key }: { key: string }) => { table.delete(key); } }),
            },
        };
    });
});

afterEach(() => {
    vi.resetModules();
    for (const name of ['drizzle-orm', '@/db/schema', '@/lib/site-files', '@/db']) vi.doUnmock(name);
});

const startProcess = async () => {
    vi.resetModules();
    return import('./artwork-palette');
};

it('reads a photo once: after a restart the stored palette comes from the database', async () => {
    const first = await startProcess();
    const palette = await first.getArtworkPalette(photoUrl);
    expect(palette?.colors.length).toBeGreaterThan(0);
    expect(table.has('paintings/cilindri.jpg')).toBe(true);

    const restarted = await startProcess();
    expect(await restarted.getArtworkPalette(photoUrl)).toEqual(palette);
    expect(readSiteFile).toHaveBeenCalledTimes(1);
});

it('does not read the photo again in a process whose palette list is older than the stored palette', async () => {
    const other = await startProcess();
    // This process reads the list while the table is still empty, and keeps it for a minute.
    expect((await other.getAllArtworkPalettes()).size).toBe(0);

    // A second process computes and stores the palette; the first keeps its module and its old list.
    const writer = await startProcess();
    const palette = await writer.getArtworkPalette(photoUrl);
    expect(readSiteFile).toHaveBeenCalledTimes(1);

    expect(await other.getArtworkPalette(photoUrl)).toEqual(palette);
    expect(readSiteFile).toHaveBeenCalledTimes(1);
});

it('reads concurrent requests for the same missing palette with one photo read', async () => {
    const process = await startProcess();
    await Promise.all(Array.from({ length: 5 }, () => process.getArtworkPalette(photoUrl)));
    expect(readSiteFile).toHaveBeenCalledTimes(1);
});

it('finds the distinct saturated colours of a painting and its average ground', async () => {
    const { paletteFromPixels } = await startProcess();
    const pixel = (r: number, g: number, b: number, times: number) => Array.from({ length: times }, () => [r, g, b]).flat();
    const data = Buffer.from([...pixel(220, 30, 20, 50), ...pixel(30, 80, 200, 30), ...pixel(240, 200, 30, 10), ...pixel(20, 20, 20, 10)]);
    const palette = paletteFromPixels(data, 3);
    expect(palette?.colors[0]).toBe('#dc1e14');
    expect(palette?.colors).toHaveLength(3);
    expect(palette?.ground).toMatch(/^#[0-9a-f]{6}$/);
    expect(paletteFromPixels(Buffer.from(pixel(128, 128, 128, 4)), 3)?.colors ?? []).toHaveLength(0);
});
