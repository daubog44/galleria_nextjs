'use server';

import { readAdminFile } from '@/lib/admin-upload';
import { readSiteFile } from '@/lib/site-files';
import type { Part } from '@google/genai';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { paintings } from '@/db/schema';
import { artistContext, generateGeminiText, suggestArtworkMetadata } from '@/lib/gemini';
import { requireAdminSession } from '@/lib/admin-session';
import { artworkImagePart, readArtworkImage, storedArtworkKey } from '@/lib/painting-images';

export async function generateSeoData(context: string) {
    await requireAdminSession();
    return generateGeminiText(
        'Scrivi in italiano titolo SEO, titolo visibile, sottotitolo e meta descrizione per questa pagina. Usa solo fatti forniti.\n'
        + 'Biografia: ' + await artistContext() + '\nPagina: ' + context.slice(0, 6_000),
        { title: 60, h1: 120, subtitle: 200, description: 160 },
    );
}

export async function generatePaintingMetadata(formData: FormData) {
    await requireAdminSession();
    const file = await readAdminFile(formData, 'image');
    const id = Number(formData.get('id'));
    let image: Part | undefined;
    if (file instanceof File && file.size > 0) {
        image = await artworkImagePart((await readArtworkImage(file)).buffer);
    } else if (Number.isSafeInteger(id) && id > 0 && id <= 2_147_483_647) {
        const [painting] = await db.select({ imageUrl: paintings.imageUrl }).from(paintings).where(eq(paintings.id, id)).limit(1);
        const imageKey = painting && await storedArtworkKey(painting.imageUrl);
        if (imageKey) {
            const content = await readSiteFile(imageKey);
            if (content) image = await artworkImagePart(content);
        } else if (painting?.imageUrl.startsWith('https://')) {
            const url = new URL(painting.imageUrl);
            const extension = url.pathname.split('.').at(-1)?.toLowerCase();
            const formats: Record<string, string> = { jpg: 'jpeg', jpeg: 'jpeg', png: 'png', webp: 'webp' };
            const format = extension && formats[extension];
            if (format && !url.username && !url.password) {
                image = { fileData: { fileUri: url.href, mimeType: 'image/' + format } };
            }
        }
    }
    if (!image) throw new Error('Seleziona un file immagine per analizzare l’opera.');

    const title = String(formData.get('title') ?? '');
    const description = String(formData.get('description') ?? '');
    return suggestArtworkMetadata(image, title, description);
}
