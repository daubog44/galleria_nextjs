import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
    vi.doUnmock('@netlify/blobs');
});

it('reads through Netlify Blobs: the loader runs once, later reads come from the cache', async () => {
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

it('hands the Blobs client error responses whose body is already read', async () => {
    vi.stubGlobal('fetch', async () => new Response('<Error>NoSuchKey</Error>', { status: 404 }));
    const { bufferedFetch } = await import('./blob-cache');
    const response = await bufferedFetch('https://edge.example/missing');
    expect(response.status).toBe(404);
    await expect(Promise.race([response.body?.cancel(), new Promise((_, reject) => setTimeout(() => reject(new Error('hung')), 500))])).resolves.toBeUndefined();
    vi.unstubAllGlobals();
});

it('keeps using the cache after a failed call, such as an expired token', async () => {
    const memory = new Map<string, unknown>();
    let failures = 1;
    vi.doMock('@netlify/blobs', () => ({
        getStore: () => ({
            get: async (key: string) => {
                if (failures-- > 0) throw new Error('Failed to decode token: Token expired');
                return memory.get(key) ?? null;
            },
            set: async (key: string, value: ArrayBuffer) => { memory.set(key, value); },
            setJSON: async () => undefined,
            delete: async () => undefined,
        }),
    }));
    const { cachedBytes } = await import('./blob-cache');
    const load = vi.fn(async () => Buffer.from('foto'));
    await cachedBytes('file/b.jpg', load);
    await cachedBytes('file/b.jpg', load);
    await cachedBytes('file/b.jpg', load);
    expect(load).toHaveBeenCalledTimes(1);
});
