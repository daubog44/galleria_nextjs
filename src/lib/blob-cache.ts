import { getStore } from '@netlify/blobs';

// Read-through cache in Netlify Blobs. The database stays the source of truth (and is what backups copy),
// but each image, header and palette is read from it once: afterwards builds, image transformations and
// visitors are served from Blobs, which persist across deploys and do not count against Neon's transfer.
// Outside Netlify (local development) the store is unavailable and every call falls back to the loader.

type Store = ReturnType<typeof getStore>;

// Why a custom fetch: for a missing key the store answers 404 at once, but the client then discards the
// body with `await res.body.cancel()`, which never settles in Netlify Functions, so every first read
// hung until the 30 s timeout. Error bodies are read in full here, so there is nothing left to cancel.
// The original fetch also keeps these calls out of Next's data cache.
const baseFetch = (globalThis.fetch as typeof fetch & { _nextOriginalFetch?: typeof fetch })._nextOriginalFetch ?? globalThis.fetch;
export const bufferedFetch: typeof fetch = async (input, init) => {
    const response = await baseFetch(input, init);
    if (response.ok || !response.body) return response;
    const body = await response.arrayBuffer();
    return new Response(body.byteLength ? body : null, { status: response.status, statusText: response.statusText, headers: response.headers });
};
let store: Store | null | undefined;

// The cache must never hold a request hostage: a slow or failing store is skipped, and after a failure
// this instance stops using it, so visitors get the file from the database instead of a timeout.
const LIMIT_MS = 2500;
async function guarded<T>(operation: () => Promise<T>): Promise<T | null> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        return await Promise.race([
            operation(),
            new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Blobs timeout')), LIMIT_MS); }),
        ]);
    } catch (error) {
        console.warn('Blob cache skipped:', error instanceof Error ? error.message : error);
        store = null;
        return null;
    } finally {
        clearTimeout(timer);
    }
}

function cacheStore() {
    if (store !== undefined) return store;
    if (process.env.GALLERY_BLOB_CACHE === '0') return (store = null);
    try {
        store = getStore({ name: 'galleria-cache', consistency: 'eventual', fetch: bufferedFetch });
    } catch {
        store = null;
    }
    return store;
}

export async function cachedBytes(key: string, load: () => Promise<Buffer | undefined>) {
    const blobs = cacheStore();
    if (blobs) {
        const hit = await guarded(() => blobs.get(key, { type: 'arrayBuffer' }));
        if (hit) return Buffer.from(hit);
    }
    const value = await load();
    if (blobs && store && value?.length) await guarded(() => blobs.set(key, new Uint8Array(value).buffer as ArrayBuffer));
    return value;
}

export async function cachedJson<T>(key: string, load: () => Promise<T | null>) {
    const blobs = cacheStore();
    if (blobs) {
        const hit = await guarded(() => blobs.get(key, { type: 'json' }) as Promise<T | null>);
        if (hit !== null && hit !== undefined) return hit;
    }
    const value = await load();
    if (blobs && store && value !== null && value !== undefined) await guarded(() => blobs.setJSON(key, value));
    return value;
}

export async function forgetCached(...keys: string[]) {
    const blobs = cacheStore();
    if (!blobs) return;
    await Promise.all(keys.map(key => guarded(() => blobs.delete(key))));
}

// Every cached entry derived from one stored file, so a replaced or deleted file never serves stale data.
export function siteFileCacheKeys(fileKey: string) {
    return [`file/${fileKey}`, `header/${fileKey}`, `palette-v2/${fileKey}`];
}
