
'use server';

import { readAdminFile } from '@/lib/admin-upload';
import { db } from '@/db';
import { paintings } from '@/db/schema';
import { and, eq, sql } from 'drizzle-orm';
import { revalidatePath, updateTag } from 'next/cache';
import { randomUUID } from 'node:crypto';

import { requireAdminSession } from '@/lib/admin-session';
import { suggestArtworkMetadata } from '@/lib/gemini';
import { artworkImagePart, readArtworkImage, storedArtworkKey } from '@/lib/painting-images';
import { deleteSiteFile, readSiteFile, siteFileKey, writeSiteFile } from '@/lib/site-files';
import { paintingPath } from '@/lib/public-paths';
import { artworkStatusLabels, priceModeLabels } from '@/lib/painting-commerce';
import { artworkMetaTitle, artworkName } from '@/lib/painting-title';

function text(form: FormData, key: string) {
    const value = form.get(key);
    return typeof value === 'string' ? value.trim() : '';
}

function decimal(form: FormData, key: 'price' | 'width' | 'height') {
    const value = text(form, key);
    if (!value) return null;
    const number = Number(value);
    const pattern = key === 'price' ? /^\d+(?:\.\d{1,2})?$/ : /^\d+(?:\.\d+)?$/;
    if (!pattern.test(value) || !Number.isFinite(Math.fround(number))) {
        throw new Error('Controlla prezzo e dimensioni.');
    }
    // Zero means "not set": a price or measurement of 0 would only ever show as a mistake.
    return number > 0 ? number : null;
}

function paintingId(form: FormData) {
    const id = Number(form.get('id'));
    if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) throw new Error('Opera non valida.');
    return id;
}

function priceModeValue(form: FormData) {
    const mode = text(form, 'priceMode');
    if (!mode) return undefined;
    if (!Object.hasOwn(priceModeLabels, mode)) throw new Error('Scegli come mostrare il prezzo.');
    return mode === 'reserved' ? null : mode;
}

function paintingFields(form: FormData) {
    const externalLink = text(form, 'externalLink');
    if (externalLink && !['https:', 'http:'].includes(new URL(externalLink).protocol)) {
        throw new Error('Inserisci un link HTTP o HTTPS.');
    }
    const status = text(form, 'acquisitionStatus');
    const yearText = text(form, 'year');
    const year = yearText ? Number(yearText) : null;
    const medium = text(form, 'medium');
    const support = text(form, 'support');
    if (status && !Object.hasOwn(artworkStatusLabels, status)) throw new Error('Seleziona uno stato valido.');
    if (year !== null && (!/^\d{4}$/.test(yearText) || year < 1000 || year > new Date().getFullYear())) {
        throw new Error('Inserisci un anno valido.');
    }
    if (medium.length > 90 || support.length > 90) throw new Error('Tecnica e supporto possono contenere fino a 90 caratteri.');
    return {
        title: text(form, 'title') || null,
        description: text(form, 'description') || null,
        price: decimal(form, 'price'),
        priceMode: priceModeValue(form),
        width: decimal(form, 'width'),
        height: decimal(form, 'height'),
        sold: status ? status === 'sold' : form.get('sold') === 'on',
        acquisitionStatus: status === 'sold' || !status ? undefined : status === 'unconfirmed' ? null : status,
        year,
        medium: medium || null,
        support: support || null,
        seoTitle: text(form, 'seoTitle') || null,
        seoDescription: text(form, 'seoDescription') || null,
        seoAltText: text(form, 'seoAltText') || null,
        externalLink: externalLink || null,
    };
}

function slugify(title: string) {
    const slug = title.normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').slice(0, 100).replace(/^-|-$/g, '');
    if (!slug) return 'opera-' + randomUUID();
    return /^\d+$/.test(slug) ? 'opera-' + slug : slug;
}

async function saveArtworkImage(stem: string, image: Awaited<ReturnType<typeof readArtworkImage>>) {
    const filename = stem + '-' + randomUUID() + '.' + image.extension;
    const key = 'paintings/' + filename;
    if (!await writeSiteFile(key, image.buffer, true)) throw new Error('Il file esiste già. Riprova.');
    return { key, url: '/sitedata/' + key };
}

function refreshArtwork(painting?: { id: number; slug: string | null }) {
    updateTag('paintings');
    revalidatePath('/');
    revalidatePath('/opere/[page]', 'page');
    revalidatePath('/admin/paintings');
    revalidatePath('/sitemap.xml');
    revalidatePath('/acquista-quadri');
    revalidatePath('/api/opere/[page]', 'page');
    revalidatePath('/api/opere/colore/[colore]', 'page');
    revalidatePath('/api/opere/formato/[formato]', 'page');
    if (painting) {
        revalidatePath(paintingPath(painting));
        revalidatePath('/opera/' + painting.id);
    } else {
        revalidatePath('/opera/[slug]', 'page');
    }
}

async function createPaintingInternal(form: FormData) {
    await requireAdminSession('paintings');
    const fields = paintingFields(form);
    const file = await readAdminFile(form, 'image');
    const image = file instanceof File && file.size > 0 ? await readArtworkImage(file) : undefined;
    const existingUrl = text(form, 'imageUrl');
    if (!image && !existingUrl) throw new Error('Seleziona un’immagine da caricare.');
    if (!image && !existingUrl.startsWith('/')) {
        const url = new URL(existingUrl);
        if (url.protocol !== 'https:' || url.username || url.password) throw new Error('URL immagine non valido.');
    } else if (!image && !await storedArtworkKey(existingUrl)) {
        throw new Error('L’immagine indicata non è disponibile.');
    }
    let suggestedTitle = '';
    let seoStatus: 'complete' | 'partial' = 'complete';
    if (!fields.seoTitle || !fields.seoDescription || !fields.seoAltText) {
        try {
            const imageKey = !image && existingUrl.startsWith('/') ? await storedArtworkKey(existingUrl) : undefined;
            const buffer = image?.buffer || (imageKey ? await readSiteFile(imageKey) : undefined);
            if (buffer && process.env.GEMINI_API?.trim()) {
                const suggestions = await suggestArtworkMetadata(await artworkImagePart(buffer), fields.title || '', fields.description || '');
                suggestedTitle = suggestions.title;
                fields.seoTitle ||= suggestions.seoTitle || null;
                fields.seoDescription ||= suggestions.seoDescription || null;
                fields.seoAltText ||= suggestions.seoAltText || null;
            }
        } catch {
            // An AI outage must not prevent a verified painting from being saved.
        }
        if (!fields.seoTitle || !fields.seoDescription || !fields.seoAltText) seoStatus = 'partial';
    }

    const baseSlug = slugify(fields.title || suggestedTitle || fields.seoTitle || '');
    const stored = image ? await saveArtworkImage(baseSlug, image) : undefined;
    let created: { id: number; slug: string | null } | undefined;
    try {
        for (let suffix = 1; suffix <= 100 && !created; suffix++) {
            const slug = suffix === 1 ? baseSlug : baseSlug + '-' + suffix;
            [created] = await db.insert(paintings)
                .values({ ...fields, imageUrl: stored?.url || existingUrl, slug })
                .onConflictDoNothing({ target: paintings.slug })
                .returning({ id: paintings.id, slug: paintings.slug });
        }
        if (!created) throw new Error('Impossibile assegnare un URL univoco all’opera.');
    } catch (error) {
        if (stored) await deleteSiteFile(stored.key);
        throw error;
    }
    refreshArtwork(created);
    return { success: true, ...created, seoStatus };
}

export async function createPainting(formData: FormData) {
    return createPaintingInternal(formData);
}

export async function createPaintingBulk(formData: FormData) {
    return createPaintingInternal(formData);
}

export async function updatePainting(form: FormData) {
    await requireAdminSession('paintings');
    const id = paintingId(form);
    const fields = paintingFields(form);
    const [existing] = await db.select().from(paintings).where(eq(paintings.id, id)).limit(1);
    if (!existing) throw new Error('Opera non trovata.');

    const file = await readAdminFile(form, 'image');
    const stored = file instanceof File && file.size > 0
        ? await saveArtworkImage(slugify(existing.slug || 'opera-' + id), await readArtworkImage(file))
        : undefined;
    try {
        const [updated] = await db.update(paintings)
            .set({ ...fields, ...(stored ? { imageUrl: stored.url } : {}) })
            .where(stored ? and(eq(paintings.id, id), eq(paintings.imageUrl, existing.imageUrl)) : eq(paintings.id, id))
            .returning({ id: paintings.id });
        if (!updated) throw new Error('L’opera è cambiata. Ricarica la pagina e riprova.');
    } catch (error) {
        if (stored) await deleteSiteFile(stored.key);
        throw error;
    }
    // Preserve previously published image URLs on replacement.
    refreshArtwork(existing);
    return { success: true, message: 'Quadro aggiornato con successo!' };
}

async function removeUnusedArtworkImage(imageUrl: string) {
    try {
        const filename = await storedArtworkKey(imageUrl);
        if (!filename) return;
        const remaining = await db.select({ imageUrl: paintings.imageUrl }).from(paintings);
        for (const reference of remaining) {
            if (siteFileKey(reference.imageUrl) === filename) return;
        }
        await deleteSiteFile(filename);
    } catch {
        // A missing file must not prevent the artwork record from being removed.
    }
}

export async function deletePainting(formData: FormData) {
    await requireAdminSession('paintings');
    const id = paintingId(formData);
    const [deleted] = await db.delete(paintings).where(eq(paintings.id, id)).returning();
    if (deleted) {
        await removeUnusedArtworkImage(deleted.imageUrl);
        refreshArtwork(deleted);
    }
}

export async function toggleSold(formData: FormData) {
    await requireAdminSession('paintings');
    const id = paintingId(formData);
    const sold = sql<boolean>`not coalesce(${paintings.sold}, false)`;
    const [updated] = await db.update(paintings).set({ sold })
        .where(eq(paintings.id, id)).returning({ id: paintings.id, slug: paintings.slug });
    if (updated) refreshArtwork(updated);
}

// Quick edits from the list and the catalogue table: only the fields sent are changed.
export async function saveCatalogueDetails(formData: FormData): Promise<{ ok: boolean; message: string }> {
    await requireAdminSession(['paintings', 'catalogo']);
    try {
        const id = paintingId(formData);
        const update: Partial<typeof paintings.$inferInsert> = {};
        if (formData.has('acquisitionStatus')) {
            const status = text(formData, 'acquisitionStatus');
            if (!Object.hasOwn(artworkStatusLabels, status)) throw new Error('Seleziona uno stato valido.');
            update.sold = status === 'sold';
            if (status !== 'sold') update.acquisitionStatus = status === 'unconfirmed' ? null : status;
        }
        if (formData.has('price')) update.price = decimal(formData, 'price');
        if (formData.has('priceMode')) update.priceMode = priceModeValue(formData) ?? null;
        if (formData.has('width')) update.width = decimal(formData, 'width');
        if (formData.has('height')) update.height = decimal(formData, 'height');
        if (formData.has('year')) {
            const yearText = text(formData, 'year');
            const year = yearText ? Number(yearText) : null;
            if (year !== null && (!/^\d{4}$/.test(yearText) || year < 1000 || year > new Date().getFullYear())) throw new Error('Inserisci un anno valido.');
            update.year = year;
        }
        for (const key of ['medium', 'support'] as const) {
            if (!formData.has(key)) continue;
            const value = text(formData, key);
            if (value.length > 90) throw new Error('Tecnica e supporto possono contenere fino a 90 caratteri.');
            update[key] = value || null;
        }
        if (!Object.keys(update).length) return { ok: true, message: 'Niente da salvare.' };
        const [updated] = await db.update(paintings).set(update).where(eq(paintings.id, id)).returning({ id: paintings.id, slug: paintings.slug });
        if (!updated) return { ok: false, message: 'Opera non trovata.' };
        refreshArtwork(updated);
        return { ok: true, message: 'Salvato.' };
    } catch (error) {
        return { ok: false, message: error instanceof Error ? error.message : 'Salvataggio non riuscito.' };
    }
}

// SEO fields an artwork can miss. Existing values are never overwritten.
type SeoField = 'seoTitle' | 'seoDescription' | 'seoAltText';

function missingSeoFields(row: { seoTitle: string | null; seoDescription: string | null; seoAltText: string | null }) {
    return (['seoTitle', 'seoDescription', 'seoAltText'] as SeoField[]).filter(field => !row[field]?.trim());
}

export async function listArtworksMissingSeo(): Promise<number[]> {
    await requireAdminSession(['paintings', 'catalogo']);
    const rows = await db.select({ id: paintings.id, seoTitle: paintings.seoTitle, seoDescription: paintings.seoDescription, seoAltText: paintings.seoAltText })
        .from(paintings).orderBy(paintings.id);
    return rows.filter(row => missingSeoFields(row).length).map(row => row.id);
}

// Fills one artwork: meta title from its name; description and alt text from Gemini looking at the photo,
// or a neutral sentence built from the title when Gemini is not available.
export async function fillArtworkSeo(id: number): Promise<{ ok: boolean; filled: SeoField[]; source: 'ai' | 'testo' | null; message?: string }> {
    await requireAdminSession(['paintings', 'catalogo']);
    if (!Number.isSafeInteger(id) || id < 1) return { ok: false, filled: [], source: null, message: 'Opera non valida.' };
    const [row] = await db.select().from(paintings).where(eq(paintings.id, id)).limit(1);
    if (!row) return { ok: false, filled: [], source: null, message: 'Opera non trovata.' };
    const missing = missingSeoFields(row);
    if (!missing.length) return { ok: true, filled: [], source: null };

    const name = artworkName(row);
    const update: Partial<Record<SeoField, string>> = {};
    let source: 'ai' | 'testo' | null = null;
    if (missing.includes('seoTitle')) {
        const title = artworkMetaTitle(row);
        if (title) update.seoTitle = title;
    }
    if (missing.includes('seoDescription') || missing.includes('seoAltText')) {
        try {
            const imageKey = await storedArtworkKey(row.imageUrl);
            const content = imageKey ? await readSiteFile(imageKey) : null;
            if (!content) throw new Error('Immagine non disponibile.');
            const suggestion = await suggestArtworkMetadata(await artworkImagePart(content), name ?? '', row.description ?? '');
            if (missing.includes('seoDescription')) update.seoDescription = suggestion.seoDescription;
            if (missing.includes('seoAltText')) update.seoAltText = suggestion.seoAltText;
            source = 'ai';
        } catch {
            if (name) {
                if (missing.includes('seoDescription')) update.seoDescription = `«${name}», dipinto originale di Gianmario Ferrari (Gianmi), pittore di Borghetto Lodigiano. Disponibilità e prezzo su richiesta all’artista.`;
                if (missing.includes('seoAltText')) update.seoAltText = `«${name}», dipinto di Gianmario Ferrari (Gianmi)`;
                source = 'testo';
            }
        }
    }
    const filled = Object.keys(update) as SeoField[];
    if (filled.length) await db.update(paintings).set(update).where(eq(paintings.id, id));
    return { ok: true, filled, source };
}

export async function finishArtworkSeoFill() {
    await requireAdminSession(['paintings', 'catalogo']);
    refreshArtwork();
}
