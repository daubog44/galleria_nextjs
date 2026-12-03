'use server';

import { db } from "@/db";
import { paintings } from "@/db/schema";
import { and, count, desc, eq, inArray, sql } from "drizzle-orm";
import { getArtworkImageSizes } from '@/lib/painting-images';
import { siteFileKey } from '@/lib/site-files';
import { getArtworkPalette } from '@/lib/artwork-palette';
import { paletteDistance } from '@/lib/colour-similarity';

import { unstable_cache } from 'next/cache';

const publicArtworkColumns = {
    id: paintings.id, title: paintings.title, description: paintings.description,
    width: paintings.width, height: paintings.height, sold: paintings.sold,
    acquisitionStatus: paintings.acquisitionStatus, year: paintings.year, medium: paintings.medium, support: paintings.support,
    imageUrl: paintings.imageUrl, slug: paintings.slug, seoTitle: paintings.seoTitle,
    seoDescription: paintings.seoDescription, seoAltText: paintings.seoAltText,
    price: paintings.price, priceMode: paintings.priceMode,
};
type PublicArtwork = Pick<typeof paintings.$inferSelect, keyof typeof publicArtworkColumns>;

async function withArtworkImageSizes(works: PublicArtwork[]) {
    const sizes = await getArtworkImageSizes(works.map(painting => painting.imageUrl));
    return works.map(painting => ({
        ...painting,
        sold: painting.sold ?? false,
        imageSize: sizes.get(siteFileKey(painting.imageUrl) || '') ?? null,
    }));
}

const getPaintingsPage = unstable_cache(
    async (page: number, limit: number) => {
        const offset = (page - 1) * limit;
        const paintingsPage = await db.select(publicArtworkColumns)
            .from(paintings)
            .orderBy(desc(paintings.createdAt), desc(paintings.id))
            .limit(limit + 1)
            .offset(offset);

        return {
            data: await withArtworkImageSizes(paintingsPage.slice(0, limit)),
            hasMore: paintingsPage.length > limit,
            error: false,
        };
    },
    ['public-paintings-with-acquisition'],
    { tags: ['paintings'] }
);

export async function getPaintings(page: number, limit: number) {
    try {
        return await getPaintingsPage(page, limit);
    } catch (error) {
        console.warn('Database connection failed in getPaintings:', error);
        return { data: [], hasMore: false, error: true };
    }
}

export const getPaintingCount = unstable_cache(
    async () => {
        const [result] = await db.select({ total: count() }).from(paintings);
        return result.total;
    },
    ['public-painting-count'],
    { tags: ['paintings'] },
);

export const getPaintingIndex = unstable_cache(
    async () => db.select({ id: paintings.id, title: paintings.title, seoTitle: paintings.seoTitle, slug: paintings.slug }).from(paintings),
    ['public-painting-index'],
    { tags: ['paintings'] },
);

export const getAvailablePaintings = unstable_cache(
    async (limit: number) => withArtworkImageSizes(await db.select(publicArtworkColumns).from(paintings)
        .where(and(eq(paintings.acquisitionStatus, 'available'), sql`${paintings.sold} is not true`))
        .orderBy(desc(paintings.createdAt), desc(paintings.id)).limit(limit)),
    ['available-paintings'],
    { tags: ['paintings'] },
);

// The catalogue in gallery order, for moving from one artwork to the next.
export const getCatalogueOrder = unstable_cache(
    async () => db.select({ id: paintings.id, slug: paintings.slug, title: paintings.title, seoTitle: paintings.seoTitle, imageUrl: paintings.imageUrl })
        .from(paintings).orderBy(desc(paintings.createdAt), desc(paintings.id)),
    ['catalogue-order-with-images'],
    { tags: ['paintings'] },
);

export async function getArtworkNeighbours(id: number) {
    const order = await getCatalogueOrder();
    const position = order.findIndex(painting => painting.id === id);
    if (position < 0) return null;
    // The carousel can flick through a window around the current work without waiting for the server:
    // six ahead and six behind, nearest first.
    const ahead = order.slice(position + 1, position + 7);
    const behind = order.slice(Math.max(0, position - 6), position).reverse();
    return { prev: order[position - 1] ?? null, next: order[position + 1] ?? null, ahead, behind, position: position + 1, total: order.length };
}

// Works whose palette is closest to this one ("colori affini"): a buyer who stops on a painting is
// usually drawn by its colours. Available works come first among similar ones; catalogue neighbours fill in.
export const getRelatedPaintings = unstable_cache(
    async (id: number, limit: number) => {
        const order = await db.select({ id: paintings.id, imageUrl: paintings.imageUrl, sold: paintings.sold, status: paintings.acquisitionStatus })
            .from(paintings).orderBy(desc(paintings.createdAt), desc(paintings.id));
        const index = order.findIndex(painting => painting.id === id);
        if (index < 0 || order.length < 2) return [];
        const palettes = new Map<number, string[]>();
        for (let start = 0; start < order.length; start += 6) {
            const batch = order.slice(start, start + 6);
            const found = await Promise.all(batch.map(work => getArtworkPalette(work.imageUrl).catch(() => null)));
            batch.forEach((work, offset) => palettes.set(work.id, found[offset]?.colors ?? []));
        }
        const own = palettes.get(id) ?? [];
        const ranked = order
            .filter(work => work.id !== id)
            .map((work, position) => ({
                id: work.id,
                // A small nudge keeps buyable works ahead of sold ones that look almost the same.
                score: paletteDistance(own, palettes.get(work.id) ?? []) + (work.sold || (work.status && work.status !== 'available') ? 6 : 0),
                position,
            }))
            .sort((a, b) => a.score - b.score || a.position - b.position);
        const ids = (Number.isFinite(ranked[0]?.score) ? ranked : order.slice(index + 1).concat(order.slice(0, index)))
            .slice(0, limit).map(work => work.id);
        const works = await db.select(publicArtworkColumns).from(paintings).where(inArray(paintings.id, ids));
        return withArtworkImageSizes(ids.flatMap(workId => works.filter(work => work.id === workId)));
    },
    ['related-paintings-by-colour'],
    { tags: ['paintings'] },
);

export const getPainting = unstable_cache(
    async (identifier: string | number) => {
        if (typeof identifier === 'string') {
            const [painting] = await db.select(publicArtworkColumns).from(paintings).where(eq(paintings.slug, identifier)).limit(1);
            if (painting) return { ...painting, sold: painting.sold ?? false };
            if (!/^\d+$/.test(identifier)) return null;
        }

        const id = Number(identifier);
        if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) return null;
        const [painting] = await db.select(publicArtworkColumns).from(paintings).where(eq(paintings.id, id)).limit(1);
        return painting ? { ...painting, sold: painting.sold ?? false } : null;
    },
    ['public-painting-detail-with-acquisition'],
    { tags: ['paintings'] }
);

import { settings, externalLinks } from "@/db/schema";

export const getSettings = unstable_cache(
    async (): Promise<Partial<typeof settings.$inferSelect>> => {
        try {
            const res = await db.select().from(settings).limit(1);
            return res[0] || {};
        } catch (error) {
            console.warn("Database connection failed in getSettings:", error);
            return {};
        }
    },
    ['settings-data'],
    { tags: ['settings'] }
);

export const getExternalLinks = unstable_cache(
    async () => {
        try {
            return await db.select().from(externalLinks).orderBy(externalLinks.order);
        } catch (error) {
            console.warn("Database connection failed in getExternalLinks:", error);
            return [];
        }
    },
    ['external-links-list'],
    { tags: ['external-links'] }
);
