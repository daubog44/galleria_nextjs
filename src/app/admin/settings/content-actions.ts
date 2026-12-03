'use server';

import { db } from '@/db';
import { paintings, biography, reviews, externalLinks, seoMetadata, settings, siteFiles, transferChunks, pressEntries } from '@/db/schema';
import { sql, eq } from 'drizzle-orm';
import AdmZip from 'adm-zip';
import { randomUUID } from 'node:crypto';
import { requireAdminSession } from '@/lib/admin-session';
import { databaseSiteFiles, deleteSiteFile, listSiteFiles, readSiteFile, validSiteFileKey, writeSiteFile } from '@/lib/site-files';
import { clearExpiredTransfers, readAdminFile } from '@/lib/admin-upload';
import { TRANSFER_PART_SIZE } from '@/lib/file-transfer';
import { revalidatePath, updateTag } from 'next/cache';
import { getBiographyContent, saveBiographyContent } from '@/lib/sitedata';

/**
 * Export all website content (Database + Assets) as a ZIP file.
 */

// A restore or a sync can change everything: every cached text, file and PDF is refreshed.
function refreshEverything() {
    for (const tag of ['paintings', 'settings', 'biography', 'press', 'style', 'seo', 'external-links', 'site-files']) updateTag(tag);
    revalidatePath('/', 'layout');
}

export async function exportContent() {
    await requireAdminSession('owner');
    try {
        console.log('Starting content export...');
        const zip = new AdmZip();

        // 1. Fetch Data from Tuple
        const allPaintings = await db.select().from(paintings);
        const allBiography = await db.select().from(biography);
        const allReviews = await db.select().from(reviews);
        const allLinks = await db.select().from(externalLinks);
        const allSeo = await db.select().from(seoMetadata);
        const allSettings = await db.select().from(settings);
        const allPress = await db.select().from(pressEntries);

        // Construct Content JSON
        const content = {
            paintings: allPaintings,
            biography: allBiography,
            reviews: allReviews,
            externalLinks: allLinks,
            seoMetadata: allSeo,
            settings: allSettings,
            pressEntries: allPress,
            version: 2,
            exportedAt: new Date().toISOString(),
        };

        // Add JSON to Zip
        zip.addFile('content.json', Buffer.from(JSON.stringify(content, null, 2)));

        for (const key of await listSiteFiles()) {
            const bytes = await readSiteFile(key);
            if (bytes) zip.addFile('assets/' + key, bytes);
        }
        const buffer = zip.toBuffer();
        const filename = `backup_galleria_${new Date().toISOString().slice(0, 10)}.zip`;
        if (databaseSiteFiles && buffer.length > TRANSFER_PART_SIZE) {
            await clearExpiredTransfers();
            const id = randomUUID();
            const parts = Math.ceil(buffer.length / TRANSFER_PART_SIZE);
            await db.transaction(async tx => {
                for (let index = 0; index < parts; index++) {
                    const offset = index * TRANSFER_PART_SIZE;
                    await tx.insert(transferChunks).values({ id, index, content: buffer.subarray(offset, offset + TRANSFER_PART_SIZE) });
                }
            });
            return { success: true, transfer: { id, parts }, filename };
        }
        return { success: true, data: buffer.toString('base64'), filename };
    } catch (error) {
        console.error('Export failed:', error);
        return { success: false, message: 'Errore durante l\'esportazione del contenuto.' };
    }
}

/**
 * Import content from a ZIP file, Overwriting existing data.
 */
export async function importContent(formData: FormData) {
    await requireAdminSession('owner');
    try {
        console.log('Starting content import...');
        const file = await readAdminFile(formData, 'file');

        if (!file || !file.name.endsWith('.zip')) {
            return { success: false, message: 'Formato file non valido. Richiesto .zip' };
        }

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const zip = new AdmZip(buffer);

        // 1. Validate Zip Content
        const contentEntry = zip.getEntry('content.json');
        if (!contentEntry) {
            return { success: false, message: 'File di backup non valido: content.json mancante.' };
        }

        // 2. Parse Data
        const contentJson = zip.readAsText(contentEntry);
        const data = JSON.parse(contentJson);

        // Basic validation of data structure
        if (!data.paintings || !data.biography) {
            return { success: false, message: 'Dati del backup corrotti o incompleti.' };
        }

        const assets = zip.getEntries().filter(entry => entry.entryName.startsWith('assets/') && !entry.isDirectory)
            .map(entry => ({ key: entry.entryName.slice('assets/'.length), content: entry }));
        if (assets.some(({ key }) => !validSiteFileKey(key))) {
            return { success: false, message: 'Il backup contiene percorsi non validi.' };
        }

        // 3. Restore Database (Transaction)
        await db.transaction(async (tx) => {
            // Delete all existing data (press entries first: they can point to a painting)
            await tx.delete(pressEntries);
            await tx.delete(paintings);
            await tx.delete(biography);
            await tx.delete(reviews);
            await tx.delete(externalLinks);
            await tx.delete(seoMetadata);
            await tx.delete(settings);

            // Insert Data
            if (data.paintings?.length > 0) {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const formattedPaintings = data.paintings.map((p: any) => ({
                    ...p,
                    createdAt: p.createdAt ? new Date(p.createdAt) : undefined, // Let defaultNow handle undefined if missing, or specific Date
                }));
                await tx.insert(paintings).values(formattedPaintings);
            }
            if (data.biography?.length > 0) await tx.insert(biography).values(data.biography);
            if (data.reviews?.length > 0) await tx.insert(reviews).values(data.reviews);
            if (data.settings?.length > 0) await tx.insert(settings).values(data.settings);
            if (data.externalLinks?.length > 0) await tx.insert(externalLinks).values(data.externalLinks);
            if (data.seoMetadata?.length > 0) await tx.insert(seoMetadata).values(data.seoMetadata);
            if (data.pressEntries?.length > 0) {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                await tx.insert(pressEntries).values(data.pressEntries.map((entry: any) => ({
                    ...entry,
                    createdAt: entry.createdAt ? new Date(entry.createdAt) : undefined,
                })));
            }

            // Reset Sequences
            await tx.execute(sql`SELECT setval(pg_get_serial_sequence('paintings', 'id'), coalesce(max(id), 1), true) FROM paintings`);
            await tx.execute(sql`SELECT setval(pg_get_serial_sequence('biography', 'id'), coalesce(max(id), 1), true) FROM biography`);
            await tx.execute(sql`SELECT setval(pg_get_serial_sequence('reviews', 'id'), coalesce(max(id), 1), true) FROM reviews`);
            await tx.execute(sql`SELECT setval(pg_get_serial_sequence('settings', 'id'), coalesce(max(id), 1), true) FROM settings`);
            await tx.execute(sql`SELECT setval(pg_get_serial_sequence('external_links', 'id'), coalesce(max(id), 1), true) FROM external_links`);
            await tx.execute(sql`SELECT setval(pg_get_serial_sequence('seo_metadata', 'id'), coalesce(max(id), 1), true) FROM seo_metadata`);
            if (databaseSiteFiles) {
                await tx.delete(siteFiles);
                for (const { key, content } of assets) await writeSiteFile(key, content.getData(), false, tx);
            }
        });
        if (!databaseSiteFiles) {
            for (const key of await listSiteFiles()) await deleteSiteFile(key);
            for (const { key, content } of assets) await writeSiteFile(key, content.getData());
        }

        refreshEverything();
        return { success: true, message: 'Ripristino completato con successo.' };

    } catch (error) {
        console.error('Import failed:', error);
        return { success: false, message: 'Errore critico durante l\'importazione.' };
    }
}

/**
 * Scan filesystem and populate DB for missing entries.
 */
export async function syncFromFiles() {
    await requireAdminSession('owner');
    try {
        console.log('Starting sync from files...');

        // 1. Paintings
        try {
            const files = await listSiteFiles('paintings');
            for (const file of files) {
                if (!/\.(jpg|jpeg|png|webp)$/i.test(file)) continue;

                const imageUrl = `/sitedata/${file}`;

                // Check redundancy
                const existing = await db.select().from(paintings).where(eq(paintings.imageUrl, imageUrl)).limit(1);

                if (existing.length === 0) {
                    await db.insert(paintings).values({
                        title: (file.split('/').at(-1) || file).split('.')[0].replace(/[-_]/g, ' '),
                        imageUrl: imageUrl,
                        width: 0,
                        height: 0,
                        // year: new Date().getFullYear(), // Removed as not in schema
                        // technique: 'Mista', // Removed as not in schema
                        sold: false,
                        description: '',
                    });
                }
            }
        } catch (e) {
            console.warn('Paintings directory scan failed:', e);
        }

        // 2. Reviews (Markdown)
        try {
            const files = await listSiteFiles('reviews');
            for (const file of files) {
                if (!/\.md$/i.test(file)) continue;

                const textContent = (await readSiteFile(file))?.toString('utf8');
                if (!textContent) continue;
                const authorName = (file.split('/').at(-1) || file).split('.')[0];
                const existing = await db.select().from(reviews).where(eq(reviews.author, authorName)).limit(1);

                if (existing.length === 0) {
                    await db.insert(reviews).values({
                        author: authorName,
                        content: textContent,
                        // stars: 5, // Not in schema
                        date: new Date().toISOString(),
                        source: 'File Import',
                        title: authorName,
                        type: 'review'
                    });
                }
            }
        } catch (e) {
            console.warn('Reviews directory scan failed:', e);
        }

        // 3. Biography
        const bioContent = await getBiographyContent();
        if (!bioContent) {
            const dbBio = await db.select().from(biography).limit(1);
            if (dbBio.length > 0 && dbBio[0].content) {
                await saveBiographyContent(dbBio[0].content);
            } else {
                await saveBiographyContent("# Biografia\n\nScrivi qui la tua storia...");
            }
        }

        refreshEverything();
        return { success: true, message: 'Sincronizzazione completata.' };
    } catch (error) {
        console.error('Sync failed:', error);
        return { success: false, message: 'Errore durante la sincronizzazione.' };
    }
}
