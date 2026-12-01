import { readSiteFile, writeSiteFile } from '@/lib/site-files';

export async function getBiographyContent(): Promise<string> {
    return (await readSiteFile('biography.md'))?.toString('utf8') ?? '';
}

export async function saveBiographyContent(content: string): Promise<void> {
    await writeSiteFile('biography.md', content);
}
