'use server';

import { readAdminFile } from '@/lib/admin-upload';
import { db } from '@/db';
import { users, settings } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { compare, hash } from 'bcryptjs';
import { revalidatePath, revalidateTag, updateTag } from 'next/cache';
import { requireAdminSession } from '@/lib/admin-session';
import { publicContactEmail } from '@/lib/seo';

export type UpdatePasswordState = {
    error?: string;
    success?: string;
} | undefined;

export async function updatePassword(prevState: UpdatePasswordState, formData: FormData): Promise<UpdatePasswordState> {
    await requireAdminSession('owner');
    const currentPassword = formData.get('currentPassword') as string;
    const newPassword = formData.get('newPassword') as string;
    const confirmPassword = formData.get('confirmPassword') as string;

    if (!currentPassword || !newPassword || !confirmPassword) {
        return { error: 'Tutti i campi sono obbligatori' };
    }

    if (newPassword !== confirmPassword) {
        return { error: 'Le nuove password non coincidono' };
    }

    if (newPassword.length < 8) {
        return { error: 'La nuova password deve essere di almeno 8 caratteri' };
    }

    try {
        // Get admin user
        const adminUser = await db.query.users.findFirst({
            where: eq(users.username, 'admin'),
        });

        if (!adminUser) {
            return { error: 'Utente non trovato' };
        }

        // Verify current password
        const isValid = await compare(currentPassword, adminUser.password);
        if (!isValid) {
            return { error: 'Password attuale non corretta' };
        }

        // Hash new password
        const hashedPassword = await hash(newPassword, 10);

        // Update password
        await db.update(users)
            .set({ password: hashedPassword })
            .where(eq(users.username, 'admin'));

        revalidatePath('/admin/settings');
        return { success: 'Password aggiornata con successo' };
    } catch (error) {
        console.error('Failed to update password:', error);
        return { error: 'Errore durante l\'aggiornamento della password' };
    }
}



export type UpdateContactInfoState = {
    error?: string;
    success?: string;
} | undefined;

export async function updateContactInfo(prevState: UpdateContactInfoState, formData: FormData): Promise<UpdateContactInfoState> {
    await requireAdminSession('settings');
    const submittedEmail = formData.get('email');
    const address = typeof submittedEmail === 'string' ? submittedEmail.trim() : '';
    const email = publicContactEmail(address) ?? '';
    if (address && !email) return { error: 'Inserisci un indirizzo email valido.' };
    const phone = formData.get('phone') as string;
    const navbarTitle = formData.get('navbarTitle') as string;

    try {
        // Check if settings exist
        const existingSettings = await db.select().from(settings).limit(1);

        if (existingSettings.length === 0) {
            // Create new settings (with default id)
            await db.insert(settings).values({
                email,
                phone,
                navbarTitle,
            });
        } else {
            // Update existing settings
            await db.update(settings)
                .set({
                    email,
                    phone,
                    navbarTitle,
                })
                .where(eq(settings.id, existingSettings[0].id));
        }

        updateTag('settings');
        revalidatePath('/admin/settings');
        revalidatePath('/contatti');
        revalidatePath('/llms.txt');
        revalidatePath('/', 'layout'); // Revalidate footer and navbar
        return { success: 'Impostazioni aggiornate con successo' };
    } catch (error) {
        console.error('Failed to update settings:', error);
        return { error: 'Errore durante l\'aggiornamento delle impostazioni' };
    }
}

import { writeSiteFile } from '@/lib/site-files';
import sharp from 'sharp';

export async function uploadSiteIcon(formData: FormData) {
    await requireAdminSession('settings');
    try {
        const file = await readAdminFile(formData, 'icon');
        if (!file) {
            return { error: 'Nessun file selezionato' };
        }

        // Validate file type (basic check)
        if (!file.type.startsWith('image/')) {
            return { error: 'Il file deve essere un\'immagine' };
        }

        const buffer = Buffer.from(await file.arrayBuffer());

        try {
            const icon192 = await sharp(buffer).resize(192, 192).png().toBuffer();
            const icon512 = await sharp(buffer).resize(512, 512).png().toBuffer();
            await writeSiteFile('icon.png', icon192);
            await writeSiteFile('icon-192x192.png', icon192);
            await writeSiteFile('icon-512x512.png', icon512);
        } catch (convertError) {
            console.error('Sharp conversion error:', convertError);
            return { error: 'Errore durante l\'elaborazione dell\'immagine.' };
        }

        revalidateTag('site-icon', "max"); // Invalidate the cached icon data
        revalidatePath('/', 'layout');
        return { success: 'Icona aggiornata con successo' };

    } catch (error) {
        console.error('Upload error:', error);
        return { error: 'Si è verificato un errore durante il caricamento' };
    }
}
