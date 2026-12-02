import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
    vi.doUnmock('@netlify/blobs');
});

it('reads through Netlify Blobs: the loader runs once, later reads come from the cache', async () => {
    vi.stubEnv('GALLERY_BLOB_CACHE', '1');
    const memory = new Map<string, unknown>();
    vi.doMock('@netlify/blobs', () => ({
        getStore: () => ({
            get: async (key: string) => memory.get(key) ?? null,
            set: async (key: string, value: ArrayBuffer) => { memory.set(key, value); },
            setJSON: async (key: string, value: unknown) => { memory.set(key, value); },
            delete: async (key: string) => { memory.delete(key); },
        }),
    }));
    const { cachedBytes, cachedJson, forgetCached } = await import('./blob-cache');
    const load = vi.fn(async () => Buffer.from('foto'));
    expect((await cachedBytes('file/a.jpg', load))?.toString()).toBe('foto');
    expect((await cachedBytes('file/a.jpg', load))?.toString()).toBe('foto');
    expect(load).toHaveBeenCalledTimes(1);

    const palette = vi.fn(async () => ({ colors: ['#123456'] }));
    await cachedJson('palette-v2/a.jpg', palette);
    expect(await cachedJson('palette-v2/a.jpg', palette)).toEqual({ colors: ['#123456'] });
    expect(palette).toHaveBeenCalledTimes(1);

    await forgetCached('file/a.jpg');
    await cachedBytes('file/a.jpg', load);
    expect(load).toHaveBeenCalledTimes(2);
});

it('falls back to the loader when Blobs are not available, as in local development', async () => {
    vi.doMock('@netlify/blobs', () => ({ getStore: () => { throw new Error('MissingBlobsEnvironmentError'); } }));
    const { cachedBytes } = await import('./blob-cache');
    const load = vi.fn(async () => Buffer.from('foto'));
    await cachedBytes('file/a.jpg', load);
    await cachedBytes('file/a.jpg', load);
    expect(load).toHaveBeenCalledTimes(2);
});
