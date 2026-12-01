'use server';

import { db } from "@/db";
import { paintings } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getArtworkImageSizes } from '@/lib/painting-images';
import { siteFileKey } from '@/lib/site-files';

import { unstable_cache } from 'next/cache';

const getPaintingsPage = unstable_cache(
    async (page: number, limit: number) => {
        const offset = (page - 1) * limit;
        const paintingsPage = await db.select()
            .from(paintings)
            .orderBy(desc(paintings.createdAt), desc(paintings.id))
            .limit(limit + 1)
            .offset(offset);

        const pagePaintings = paintingsPage.slice(0, limit);
        const sizes = await getArtworkImageSizes(pagePaintings.map(painting => painting.imageUrl));
        return {
            data: pagePaintings.map(painting => ({
                ...painting,
                sold: painting.sold ?? false,
                imageSize: sizes.get(siteFileKey(painting.imageUrl) || '') ?? null,
            })),
            hasMore: paintingsPage.length > limit,
            error: false,
        };
    },
    ['paintings-list-with-image-sizes'],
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

export const getPainting = unstable_cache(
    async (identifier: string | number) => {
        if (typeof identifier === 'string') {
            const [painting] = await db.select().from(paintings).where(eq(paintings.slug, identifier)).limit(1);
            if (painting) return { ...painting, sold: painting.sold ?? false };
            if (!/^\d+$/.test(identifier)) return null;
        }

        const id = Number(identifier);
        if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) return null;
        const [painting] = await db.select().from(paintings).where(eq(paintings.id, id)).limit(1);
        return painting ? { ...painting, sold: painting.sold ?? false } : null;
    },
    ['painting-detail'],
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
