'use server';

import { db } from '@/db';
import { reviews } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { revalidatePath, updateTag } from 'next/cache';
import { randomUUID } from 'node:crypto';
import { requireAdminSession } from '@/lib/admin-session';

import { deleteSiteFile, siteFileKey, writeSiteFile } from '@/lib/site-files';

function field(form: FormData, key: string) {
    return String(form.get(key) ?? '').trim();
}

function reviewFields(form: FormData) {
    const title = field(form, 'title');
    const content = String(form.get('content') ?? '');
    if (!title || !content.trim()) throw new Error('Titolo e testo sono obbligatori.');
    return {
        title, content,
        author: field(form, 'author') || null,
        source: field(form, 'source') || null,
        date: field(form, 'date') || null,
        type: field(form, 'type') || 'review',
        imageUrl: field(form, 'imageUrl') || null,
        seoTitle: field(form, 'seoTitle') || null,
        seoDescription: field(form, 'seoDescription') || null,
        seoAltText: field(form, 'seoAltText') || null,
    };
}

function reviewId(form: FormData) {
    const id = Number(form.get('id'));
    if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) throw new Error('Recensione non valida.');
    return id;
}

function slugify(title: string) {
    return title.normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').slice(0, 100).replace(/^-|-$/g, '') || 'recensione-' + randomUUID();
}

function refreshReview() {
    updateTag('style');
    revalidatePath('/admin/reviews');
    revalidatePath('/stile');
    revalidatePath('/stile/[slug]', 'page');
    revalidatePath('/sitemap.xml');
}

function reviewFileKey(url: string | null) {
    const key = siteFileKey(url);
    return key && /^reviews\/[^/]+\.md$/.test(key) ? key : undefined;
}

export async function createReview(formData: FormData) {
    await requireAdminSession('reviews');
    const fields = reviewFields(formData);
    const baseSlug = slugify(fields.title);
    for (let suffix = 1; suffix <= 100; suffix++) {
        const slug = suffix === 1 ? baseSlug : baseSlug + '-' + suffix;
        const filePath = '/sitedata/reviews/' + slug + '.md';
        const key = 'reviews/' + slug + '.md';
        if (!await writeSiteFile(key, fields.content, true)) continue;

        let created;
        try {
            [created] = await db.insert(reviews).values({ ...fields, slug, filePath })
                .onConflictDoNothing({ target: reviews.slug }).returning({ id: reviews.id });
        } catch (error) {
            await deleteSiteFile(key);
            throw error;
        }
        if (created) {
            refreshReview();
            return { success: true, message: 'Recensione creata con successo' };
        }
        await deleteSiteFile(key);
    }
    throw new Error('Impossibile assegnare un URL univoco alla recensione.');
}

export async function updateReview(formData: FormData) {
    await requireAdminSession('reviews');
    const id = reviewId(formData);
    const fields = reviewFields(formData);
    await db.transaction(async tx => {
        const [existing] = await tx.select().from(reviews).where(eq(reviews.id, id)).for('update');
        if (!existing) throw new Error('Recensione non trovata.');
        const slug = existing.slug || slugify(fields.title) + '-' + id;
        const key = reviewFileKey(existing.filePath) || 'reviews/' + slug + '.md';
        await tx.update(reviews).set({ ...fields, slug, filePath: '/sitedata/' + key }).where(eq(reviews.id, id));
        await writeSiteFile(key, fields.content, false, tx);
    });
    refreshReview();
    return { success: true, message: 'Recensione aggiornata con successo' };
}

export async function deleteReview(formData: FormData) {
    await requireAdminSession('reviews');
    const [review] = await db.delete(reviews).where(eq(reviews.id, reviewId(formData))).returning();
    const key = reviewFileKey(review?.filePath ?? null);
    if (key && review?.filePath) {
        const [reference] = await db.select({ id: reviews.id }).from(reviews)
            .where(eq(reviews.filePath, review.filePath)).limit(1);
        if (!reference) await deleteSiteFile(key).catch(() => undefined);
    }
    refreshReview();
}
