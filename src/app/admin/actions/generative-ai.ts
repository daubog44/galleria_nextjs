'use server';

import { requireAdminSession } from '@/lib/admin-session';
import { artistContext, generateGeminiText } from '@/lib/gemini';

export async function generateReviewSeo(data: { title: string; author: string; date: string; content: string }) {
    await requireAdminSession();
    return generateGeminiText(
        'Scrivi in italiano titolo SEO e meta descrizione per la recensione o l’articolo. Usa solo fatti forniti.\n'
        + 'Biografia: ' + await artistContext() + '\nTitolo: ' + data.title.slice(0, 200)
        + '\nAutore: ' + data.author.slice(0, 200) + '\nData: ' + data.date.slice(0, 30)
        + '\nContenuto: ' + data.content.slice(0, 5_000),
        { seoTitle: 60, seoDescription: 160 },
    );
}
