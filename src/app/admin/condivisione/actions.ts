'use server';

import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { db } from '@/db';
import { adminShareLinks } from '@/db/schema';
import { requireAdminSession } from '@/lib/admin-session';
import { hashShareToken, isShareScope, newShareToken } from '@/lib/admin-share';

const durations = { '1': 1, '7': 7, '30': 30, '90': 90 } as const;

export type CreateShareState = { url?: string; error?: string };

export async function createShareLink(_state: CreateShareState, form: FormData): Promise<CreateShareState> {
    await requireAdminSession('owner');
    const label = String(form.get('label') ?? '').trim().slice(0, 80);
    const scope = String(form.get('scope') ?? '');
    const days = durations[String(form.get('days')) as keyof typeof durations];
    if (!label) return { error: 'Scrivi per chi è il link, così lo riconosci nell’elenco.' };
    if (!isShareScope(scope) || !days) return { error: 'Scegli la sezione e la durata.' };
    const token = newShareToken();
    try {
        await db.insert(adminShareLinks).values({ label, scope, tokenHash: await hashShareToken(token), expiresAt: new Date(Date.now() + days * 86_400_000) });
    } catch {
        return { error: 'Link non creato: riprova. Se succede ancora, il database va aggiornato (migrazione 0006).' };
    }
    revalidatePath('/admin/condivisione');
    const host = (await headers()).get('host');
    const origin = host ? `${host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https'}://${host}` : '';
    return { url: `${origin}/admin/accesso/${token}` };
}

export async function revokeShareLink(form: FormData) {
    await requireAdminSession('owner');
    const id = String(form.get('id') ?? '');
    if (!/^[0-9a-f-]{36}$/.test(id)) return;
    await db.update(adminShareLinks).set({ revokedAt: new Date() }).where(eq(adminShareLinks.id, id));
    revalidatePath('/admin/condivisione');
}
