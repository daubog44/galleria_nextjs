import { getStore } from '@netlify/blobs';

// Read-through cache in Netlify Blobs. The database stays the source of truth (and is what backups copy),
// but each image, header and palette is read from it once: afterwards builds, image transformations and
// visitors are served from Blobs, which persist across deploys and do not count against Neon's transfer.
// Outside Netlify (local development) the store is unavailable and every call falls back to the loader.

type Store = ReturnType<typeof getStore>;
let store: Store | null | undefined;

function cacheStore() {
    if (store !== undefined) return store;
    try {
        store = getStore({ name: 'galleria-cache', consistency: 'eventual' });
    } catch {
        store = null;
    }
    return store;
}

export async function cachedBytes(key: string, load: () => Promise<Buffer | undefined>) {
    const blobs = cacheStore();
    if (blobs) {
        const hit = await blobs.get(key, { type: 'arrayBuffer' }).catch(() => null);
        if (hit) return Buffer.from(hit);
    }
    const value = await load();
    if (blobs && value?.length) await blobs.set(key, new Uint8Array(value).buffer as ArrayBuffer).catch(() => undefined);
    return value;
}

export async function cachedJson<T>(key: string, load: () => Promise<T | null>) {
    const blobs = cacheStore();
    if (blobs) {
        const hit = await blobs.get(key, { type: 'json' }).catch(() => null) as T | null;
        if (hit !== null && hit !== undefined) return hit;
    }
    const value = await load();
    if (blobs && value !== null && value !== undefined) await blobs.setJSON(key, value).catch(() => undefined);
    return value;
}

export async function forgetCached(...keys: string[]) {
    const blobs = cacheStore();
    if (!blobs) return;
    await Promise.all(keys.map(key => blobs.delete(key).catch(() => undefined)));
}

// Every cached entry derived from one stored file, so a replaced or deleted file never serves stale data.
export function siteFileCacheKeys(fileKey: string) {
    return [`file/${fileKey}`, `header/${fileKey}`, `palette-v2/${fileKey}`];
}
