
'use server';


import { readAdminFile } from '@/lib/admin-upload';
import { db } from '@/db';
import { biography, seoMetadata } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { revalidatePath, updateTag } from 'next/cache';
// import { updateMetadataFile } from '@/lib/metadata-utils'; removed
import { requireAdminSession } from '@/lib/admin-session';
import { deleteSiteFile, siteFileKey, writeSiteFile } from '@/lib/site-files';
import { saveBiographyContent } from '@/lib/sitedata';

export async function uploadBiographyImageAction(formData: FormData) {
    await requireAdminSession('biography');
    const file = await readAdminFile(formData, 'file');
    if (!(file instanceof File) || !file.size) return { success: false, error: 'Seleziona un’immagine.' };
    const filename = file.name.replaceAll(' ', '_').replace(/[\\/]/g, '_');
    const key = 'biography/' + filename;
    try {
        await writeSiteFile(key, Buffer.from(await file.arrayBuffer()));
        return { success: true, url: '/sitedata/biography/' + encodeURIComponent(filename) };
    } catch {
        return { success: false, error: 'Errore durante l’aggiornamento dell’immagine.' };
    }
}

export async function updateBiography(formData: FormData) {
    await requireAdminSession('biography');
    const content = formData.get('content') as string;
    const seoTitle = formData.get('seoTitle') as string;
    const seoDescription = formData.get('seoDescription') as string;
    const imageUrl = formData.get('imageUrl') as string;

    // Save content to file (primary source)
    await saveBiographyContent(content);

    // Check if biography exists
    const existing = await db.select().from(biography).limit(1);

    if (existing.length > 0) {
        // Handle image deletion if changed
        if (existing[0].imageUrl && imageUrl && existing[0].imageUrl !== imageUrl) {
            const key = siteFileKey(existing[0].imageUrl);
            if (key?.startsWith('biography/')) await deleteSiteFile(key).catch(() => undefined);
        }

        await db.update(biography)
            .set({ content, imageUrl }) // Update DB too for now as cache/backup, or can set content to ''
            .where(eq(biography.id, existing[0].id));
    } else {
        await db.insert(biography).values({ content, imageUrl });
    }

    // Update SEO
    const existingSeo = await db.select().from(seoMetadata).where(eq(seoMetadata.pageKey, 'biography')).limit(1);
    if (existingSeo.length > 0) {
        await db.update(seoMetadata)
            .set({ title: seoTitle, description: seoDescription })
            .where(eq(seoMetadata.pageKey, 'biography'));
    } else {
        await db.insert(seoMetadata).values({
            pageKey: 'biography',
            title: seoTitle,
            description: seoDescription,
        });
    }

    // await updateMetadataFile(); removed

    // updateTag, not revalidateTag(…, 'max'): the next visit shows the new text instead of the old one once more.
    updateTag('biography');
    revalidatePath('/admin/biography');
    revalidatePath('/biografia');
    revalidatePath('/sitemap.xml');

    return { success: true, message: 'Biografia aggiornata con successo!' };
}

