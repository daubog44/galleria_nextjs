import { asc, desc, eq, sql } from 'drizzle-orm';
import { unstable_cache } from 'next/cache';
import { db } from '@/db';
import { paintings, pressEntries } from '@/db/schema';

export const pressOrder = [
    desc(pressEntries.featured),
    sql`${pressEntries.year} desc nulls last`,
    desc(pressEntries.createdAt),
    asc(pressEntries.id),
] as const;

export const getPublishedPress = unstable_cache(
    () => db.select({
        id: pressEntries.id,
        title: pressEntries.title,
        publication: pressEntries.publication,
        year: pressEntries.year,
        url: pressEntries.url,
        description: pressEntries.description,
        artwork: {
            id: paintings.id,
            title: paintings.title,
            seoTitle: paintings.seoTitle,
            seoAltText: paintings.seoAltText,
            slug: paintings.slug,
            imageUrl: paintings.imageUrl,
        },
    }).from(pressEntries).leftJoin(paintings, eq(pressEntries.paintingId, paintings.id))
        .where(eq(pressEntries.published, true)).orderBy(...pressOrder),
    ['published-press-entries'],
    { tags: ['press', 'paintings'] },
);

export type PublishedPressEntry = Awaited<ReturnType<typeof getPublishedPress>>[number];
