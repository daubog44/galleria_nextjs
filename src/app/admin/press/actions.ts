'use server';

import { eq, sql } from 'drizzle-orm';
import { revalidatePath, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db } from '@/db';
import { pressEntries } from '@/db/schema';
import { requireAdminSession } from '@/lib/admin-session';

const articleFields = z.object({
    id: z.union([z.literal(''), z.uuid()]),
    title: z.string().trim().min(1, 'Inserisci il titolo.').max(180, 'Il titolo può contenere fino a 180 caratteri.'),
    publication: z.string().trim().min(1, 'Inserisci la testata.').max(100, 'La testata può contenere fino a 100 caratteri.'),
    url: z.string().trim().max(2048, 'Il link è troppo lungo.')
        .pipe(z.url({ protocol: /^https?$/i, normalize: true, error: 'Inserisci un link completo che inizi con https:// o http://.' }))
        .refine(value => !new URL(value).username && !new URL(value).password, 'Il link deve essere accessibile senza credenziali.'),
    year: z.union([z.literal(''), z.coerce.number().int().min(1000).max(9999, 'Inserisci un anno a quattro cifre.')]),
    description: z.string().trim().min(1, 'Inserisci una breve descrizione.').max(440, 'La descrizione può contenere fino a 440 caratteri.'),
    paintingId: z.union([z.literal(''), z.coerce.number().int().positive().max(2_147_483_647)]),
});

export async function savePressEntry(_state: string, form: FormData) {
    await requireAdminSession('press');
    const parsed = articleFields.safeParse(Object.fromEntries(form));
    if (!parsed.success) return parsed.error.issues[0]?.message || 'Controlla i dati dell’articolo.';

    const { id, year, paintingId, ...entry } = parsed.data;
    const published = form.get('published') === 'on';
    const featured = published && form.get('featured') === 'on';
    const values = { ...entry, year: year || null, paintingId: paintingId || null, published, featured };

    try {
        await db.transaction(async tx => {
            // Serialize changes to the single feature slot, including changes by concurrent editors.
            await tx.execute(sql`lock table press_entries in share row exclusive mode`);
            if (featured) await tx.update(pressEntries).set({ featured: false }).where(eq(pressEntries.featured, true));

            const rows = id
                ? await tx.update(pressEntries).set(values).where(eq(pressEntries.id, id)).returning({ id: pressEntries.id })
                : await tx.insert(pressEntries).values(values).returning({ id: pressEntries.id });
            if (!rows.length) throw new Error('Articolo non trovato.');
        });
    } catch (error) {
        const failure = error as { code?: string; cause?: { code?: string }; message?: string };
        const code = failure.cause?.code || failure.code;
        if (code === '23505') return 'Questo link è già presente nella rassegna.';
        if (code === '23503') return 'L’opera selezionata è stata rimossa. Scegline un’altra oppure lascia il campo vuoto.';
        if (failure.message === 'Articolo non trovato.') return failure.message;
        console.error('Salvataggio articolo non riuscito:', error);
        return 'Impossibile salvare l’articolo. Riprova tra poco.';
    }

    updateTag('press');
    revalidatePath('/admin/press');
    revalidatePath('/stile');
    revalidatePath('/biografia');
    revalidatePath('/catalogo.pdf');
    redirect('/admin/press?salvato=1');
}
