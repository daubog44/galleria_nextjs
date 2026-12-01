import { afterEach, expect, it, vi } from 'vitest';
import { suggestArtworkMetadata } from './gemini';

const generateContent = vi.hoisted(() => vi.fn());
vi.mock('@google/genai', () => ({
    GoogleGenAI: class { models = { generateContent }; },
}));
vi.mock('@/db', () => ({ db: {} }));
vi.mock('@/lib/sitedata', () => ({ getBiographyContent: async () => 'Biografia verificata.' }));

afterEach(() => {
    generateContent.mockReset();
    vi.unstubAllEnvs();
});

const metadata = {
    title: ' Blu ', description: 'Cerchi blu su fondo chiaro.',
    seoTitle: 'Cerchi blu di Gianmi', seoDescription: 'Dipinto di Gianmi con cerchi blu.',
    seoAltText: 'Tre cerchi blu su fondo chiaro',
};

it('uses a common contract with a distinct SEO title and no generated prices or dimensions', async () => {
    vi.stubEnv('GEMINI_API', 'preview-only');
    generateContent.mockResolvedValue({ text: JSON.stringify({ ...metadata, price: 99, width: 10 }) });
    const data = await suggestArtworkMetadata({ inlineData: { data: 'test', mimeType: 'image/jpeg' } });
    expect(data).toEqual({ ...metadata, title: 'Blu' });
    const { config, contents } = generateContent.mock.calls[0][0];
    expect(config.responseJsonSchema.required).toEqual(Object.keys(metadata));
    expect(contents[0].parts[0].text).toContain('Biografia verificata.');
});

it('rejects a response missing the SEO title before any fields are saved', async () => {
    vi.stubEnv('GEMINI_API', 'preview-only');
    generateContent.mockResolvedValue({ text: JSON.stringify({ ...metadata, seoTitle: '' }) });
    await expect(suggestArtworkMetadata({})).rejects.toThrow('Risposta Gemini incompleta.');
});

it('reports a missing key without sending a request', async () => {
    vi.stubEnv('GEMINI_API', '');
    await expect(suggestArtworkMetadata({})).rejects.toThrow('API Gemini non configurata.');
    expect(generateContent).not.toHaveBeenCalled();
});
