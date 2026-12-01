import { GoogleGenAI, type Part } from '@google/genai';
import { db } from '@/db';
import { biography } from '@/db/schema';
import { getBiographyContent } from '@/lib/sitedata';

export async function artistContext() {
    const content = await getBiographyContent();
    if (content.trim()) return content.slice(0, 5_000);
    const [record] = await db.select({ content: biography.content }).from(biography).limit(1);
    return record?.content.slice(0, 5_000) || '';
}

export async function generateGeminiText<const Field extends string>(
    prompt: string, fields: Record<Field, number>, image?: Part,
): Promise<Record<Field, string>> {
    const apiKey = process.env.GEMINI_API?.trim();
    if (!apiKey) throw new Error('API Gemini non configurata.');

    const properties = Object.fromEntries(Object.keys(fields).map(key => [key, { type: 'string' }]));
    const result = await new GoogleGenAI({ apiKey, httpOptions: { timeout: 25_000 } }).models.generateContent({
        model: 'gemini-flash-latest',
        contents: [{ role: 'user', parts: image ? [{ text: prompt }, image] : [{ text: prompt }] }],
        config: {
            responseMimeType: 'application/json',
            responseJsonSchema: { type: 'object', properties, required: Object.keys(fields), additionalProperties: false },
        },
    });
    const data: unknown = JSON.parse(result.text ?? '{}');
    if (!data || typeof data !== 'object') throw new Error('Risposta Gemini non valida.');

    const values = data as Record<string, unknown>;
    const entries = (Object.keys(fields) as Field[]).map(key => {
        const value = values[key];
        if (typeof value !== 'string' || !value.trim()) throw new Error('Risposta Gemini incompleta.');
        return [key, [...value.trim()].slice(0, fields[key]).join('')];
    });
    return Object.fromEntries(entries) as Record<Field, string>;
}

export async function suggestArtworkMetadata(image: Part, title = '', description = '') {
    return generateGeminiText(
        'Descrivi quest’opera in italiano. Proponi un titolo se il titolo ufficiale manca, una descrizione visiva, '
        + 'un titolo SEO distinto, una meta descrizione e un testo alternativo preciso. '
        + 'Usa soltanto ciò che è visibile e i fatti forniti. Evita stime, prezzi, misure e tecniche non confermate.\n'
        + 'Biografia: ' + await artistContext() + '\nTitolo ufficiale: ' + title.slice(0, 120)
        + '\nDescrizione esistente: ' + description.slice(0, 2_000),
        { title: 120, description: 600, seoTitle: 60, seoDescription: 160, seoAltText: 240 },
        image,
    );
}
