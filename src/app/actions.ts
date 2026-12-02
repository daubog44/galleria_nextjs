'use server';

import { db } from "@/db";
import { paintings } from "@/db/schema";
import { and, count, desc, eq, inArray, sql } from "drizzle-orm";
import { getArtworkImageSizes } from '@/lib/painting-images';
import { siteFileKey } from '@/lib/site-files';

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
    async () => db.select({ id: paintings.id, slug: paintings.slug, title: paintings.title, seoTitle: paintings.seoTitle })
        .from(paintings).orderBy(desc(paintings.createdAt), desc(paintings.id)),
    ['catalogue-order'],
    { tags: ['paintings'] },
);

export async function getArtworkNeighbours(id: number) {
    const order = await getCatalogueOrder();
    const position = order.findIndex(painting => painting.id === id);
    if (position < 0) return null;
    return { prev: order[position - 1] ?? null, next: order[position + 1] ?? null, position: position + 1, total: order.length };
}

// Neighbouring works in catalogue order, so every artwork page links onward to others.
export const getRelatedPaintings = unstable_cache(
    async (id: number, limit: number) => {
        const order = await db.select({ id: paintings.id }).from(paintings).orderBy(desc(paintings.createdAt), desc(paintings.id));
        const index = order.findIndex(painting => painting.id === id);
        if (index < 0 || order.length < 2) return [];
        const ids = Array.from({ length: Math.min(limit, order.length - 1) }, (_, step) => order[(index + step + 1) % order.length].id);
        const works = await db.select(publicArtworkColumns).from(paintings).where(inArray(paintings.id, ids));
        return withArtworkImageSizes(ids.flatMap(workId => works.filter(work => work.id === workId)));
    },
    ['related-paintings'],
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
