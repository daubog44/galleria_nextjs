'use server';

import { eq } from 'drizzle-orm';
import { revalidatePath, updateTag } from 'next/cache';
import { db } from '@/db';
import { settings } from '@/db/schema';
import { requireAdminSession } from '@/lib/admin-session';
import { normaliseAppearance } from '@/lib/appearance';

export async function saveAppearance(formData: FormData): Promise<{ ok: boolean; message: string }> {
    await requireAdminSession('aspetto');
    const on = (key: string) => formData.get(key) === 'on';
    const appearance = normaliseAppearance({
        accent: formData.get('accent'),
        theme: formData.get('theme'),
        columns: Number(formData.get('columns')),
        motion: formData.get('motion'),
        wall: on('wall'), frames: formData.get('frames'), swatches: on('swatches'), colourFilter: on('colourFilter'),
        heroShapes: on('heroShapes'), paintedTitle: on('paintedTitle'), quotes: on('quotes'), promise: on('promise'),
    });
    try {
        const [current] = await db.select({ id: settings.id }).from(settings).limit(1);
        if (current) await db.update(settings).set({ appearance }).where(eq(settings.id, current.id));
        else await db.insert(settings).values({ appearance });
    } catch {
        return { ok: false, message: 'Salvataggio non riuscito: controlla che la migrazione 0004 sia stata applicata.' };
    }
    updateTag('settings');
    revalidatePath('/', 'layout');
    return { ok: true, message: 'Aspetto del sito aggiornato.' };
}
