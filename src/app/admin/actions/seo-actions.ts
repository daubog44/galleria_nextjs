'use server';

import { db } from '@/db';
import { seoMetadata } from '@/db/schema';
import { revalidatePath, updateTag } from 'next/cache';
import { requireAdminSession } from '@/lib/admin-session';

const pagePaths = new Map([
    ['home', '/'], ['biography', '/biografia'], ['reviews', '/stile'], ['contact', '/contatti'],
]);

export async function updatePageSeo(formData: FormData) {
    await requireAdminSession();
    const pageKey = String(formData.get('pageKey') ?? '');
    const publicPath = pagePaths.get(pageKey);
    if (!publicPath) throw new Error('Pagina SEO non valida.');

    const fields = {
        title: String(formData.get('seoTitle') ?? '').trim() || null,
        h1: String(formData.get('seoH1') ?? '').trim() || null,
        subtitle: String(formData.get('seoSubtitle') ?? '').trim() || null,
        description: String(formData.get('seoDescription') ?? '').trim() || null,
        ...(formData.has('seoAltText') ? { imageAltText: String(formData.get('seoAltText') ?? '').trim() || null } : {}),
    };
    await db.insert(seoMetadata).values({ pageKey, ...fields })
        .onConflictDoUpdate({ target: seoMetadata.pageKey, set: fields });
    updateTag('seo');
    revalidatePath(publicPath);
}
