import { promises as fs } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { revalidateTag } from 'next/cache';
import { eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/db';
import { siteFiles } from '@/db/schema';
import { cachedBytes, forgetCached, siteFileCacheKeys } from '@/lib/blob-cache';

const root = path.join(process.cwd(), 'public', 'sitedata');
type StoreDb = Pick<typeof db, 'select' | 'insert' | 'delete'>;
export const databaseSiteFiles = process.env.GALLERY_STORAGE === 'postgres';

export function validSiteFileKey(key: string) {
    return !!key && Buffer.byteLength(key) <= 1024 && !/[\\\x00-\x1f\x7f]/.test(key)
        && key.split('/').every(part => !!part && !part.startsWith('.'));
}

export function siteFileKey(url: string | null) {
    const raw = url?.split(/[?#]/, 1)[0].replace(/^\/paintings\//, '/sitedata/paintings/');
    if (!raw?.startsWith('/sitedata/')) return undefined;
    try {
        const key = decodeURIComponent(raw.slice('/sitedata/'.length));
        return validSiteFileKey(key) ? key : undefined;
    } catch { return undefined; }
}

function filePath(key: string) {
    if (!validSiteFileKey(key)) throw new Error('Percorso del file non valido.');
    return path.join(root, key);
}

async function readDatabaseFile(key: string, database: StoreDb) {
    const [file] = await database.select({ content: siteFiles.content }).from(siteFiles).where(eq(siteFiles.key, key));
    return file?.content;
}

const reading = new Map<string, Promise<Buffer | undefined>>();

// Files other than artwork photos keep their name when replaced: the CDN copy is dropped at once.
// Outside a request (scripts, tests) there is no CDN copy to drop.
function expireCdnCopy(key: string) {
    if (key.startsWith('paintings/')) return;
    try { revalidateTag('site-files', { expire: 0 }); } catch { /* not in a request */ }
}

export async function readSiteFile(key: string, database: StoreDb = db) {
    const filename = filePath(key);
    if (databaseSiteFiles) {
        // Inside a transaction read the database directly; otherwise read through the Blobs cache.
        if (database !== db) return readDatabaseFile(key, database);
        // Concurrent reads of the same file in this process share one database read.
        // Artwork photos never change under the same name, so they go through the Blobs cache.
        // Other files are replaced in place, and Blobs spreads a change only within about a minute:
        // they are small, read from the database, and the CDN keeps them until the next save.
        let pending = reading.get(key);
        if (!pending) {
            const load = () => readDatabaseFile(key, db);
            pending = (key.startsWith('paintings/') ? cachedBytes(`file/${key}`, load) : load()).finally(() => reading.delete(key));
            reading.set(key, pending);
        }
        return pending;
    }
    try {
        const actual = await fs.realpath(filename);
        if (!actual.startsWith(await fs.realpath(root) + path.sep)) return undefined;
        return await fs.readFile(actual);
    } catch (error) {
        if (['ENOENT', 'ENOTDIR', 'EISDIR'].includes((error as NodeJS.ErrnoException).code || '')) return undefined;
        throw error;
    }
}

export async function readSiteFileImageHeaders(keys: string[]) {
    const bytes = 8192;
    const headers = new Map<string, Buffer>();
    if (!keys.length) return headers;

    if (databaseSiteFiles) {
        // Headers come from the Blobs cache; only the missing ones are read from the database, in one query.
        const missing: string[] = [];
        await Promise.all(keys.map(async key => {
            const cached = await cachedBytes(`header/${key}`, async () => undefined);
            if (cached) headers.set(key, cached);
            else missing.push(key);
        }));
        if (missing.length) {
            const files = await db.select({
                key: siteFiles.key,
                header: sql<Buffer>`substring(${siteFiles.content} from 1 for ${bytes})`,
            }).from(siteFiles).where(inArray(siteFiles.key, missing));
            await Promise.all(files.map(async ({ key, header }) => {
                headers.set(key, header);
                await cachedBytes(`header/${key}`, async () => Buffer.from(header));
            }));
        }
    } else {
        await Promise.all(keys.map(async key => {
            const file = await readSiteFile(key);
            if (file) headers.set(key, file.subarray(0, bytes));
        }));
    }

    return headers;
}

export async function siteFileExists(key: string) {
    if (!databaseSiteFiles) return !!await readSiteFile(key);
    const [file] = await db.select({ key: siteFiles.key }).from(siteFiles).where(eq(siteFiles.key, key));
    return !!file;
}

export async function writeSiteFile(key: string, data: Buffer | string, exclusive = false, database: StoreDb = db) {
    const filename = filePath(key);
    const content = Buffer.isBuffer(data) ? data : Buffer.from(data);
    if (databaseSiteFiles) {
        const insert = database.insert(siteFiles).values({ key, content });
        // Cached copies are dropped after the write, so a read in between cannot cache the old bytes again.
        const forget = async () => {
            await forgetCached(...siteFileCacheKeys(key));
            if (key.startsWith('paintings/')) await (await import('@/lib/artwork-palette')).forgetArtworkPalette(key);
            expireCdnCopy(key);
        };
        if (exclusive) {
            const written = (await insert.onConflictDoNothing().returning({ key: siteFiles.key })).length === 1;
            if (written) await forget();
            return written;
        }
        await insert.onConflictDoUpdate({ target: siteFiles.key, set: { content } });
        await forget();
        return true;
    }
    await fs.mkdir(path.dirname(filename), { recursive: true });
    if (!exclusive) {
        const staging = filename + '.' + randomUUID() + '.tmp';
        try {
            await fs.writeFile(staging, content, { flag: 'wx' });
            await fs.rename(staging, filename);
        } finally {
            await fs.rm(staging, { force: true });
        }
        return true;
    }
    try {
        await fs.writeFile(filename, content, { flag: 'wx' });
    } catch (error) {
        if (exclusive && (error as NodeJS.ErrnoException).code === 'EEXIST') return false;
        if (exclusive) await fs.rm(filename, { force: true });
        throw error;
    }
    return true;
}

export async function deleteSiteFile(key: string, database: StoreDb = db) {
    const filename = filePath(key);
    if (databaseSiteFiles) {
        await database.delete(siteFiles).where(eq(siteFiles.key, key));
        await forgetCached(...siteFileCacheKeys(key));
        if (key.startsWith('paintings/')) await (await import('@/lib/artwork-palette')).forgetArtworkPalette(key);
        expireCdnCopy(key);
    }
    else await fs.rm(filename, { force: true });
}

export async function listSiteFiles(directory = ''): Promise<string[]> {
    if (databaseSiteFiles) {
        const prefix = directory ? directory + '/' : '';
        const files = await db.select({ key: siteFiles.key }).from(siteFiles)
            .where(sql`left(${siteFiles.key}, ${prefix.length}) = ${prefix}`);
        return files.map(file => file.key);
    }
    try {
        const entries = await fs.readdir(directory ? filePath(directory) : root, { withFileTypes: true });
        const files = await Promise.all(entries.map(entry => {
            const key = directory ? directory + '/' + entry.name : entry.name;
            if (!validSiteFileKey(key)) return [];
            if (entry.isDirectory()) return listSiteFiles(key);
            return entry.isFile() ? [key] : [];
        }));
        return files.flat();
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
        throw error;
    }
}
