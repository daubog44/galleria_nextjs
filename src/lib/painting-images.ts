import sharp from 'sharp';

import { readSiteFileImageHeaders, siteFileExists, siteFileKey } from '@/lib/site-files';

export async function getArtworkImageSizes(urls: string[]) {
    const keys = [...new Set(urls.map(siteFileKey).filter(key => key !== undefined))];
    const sizes = new Map<string, { width: number; height: number }>();
    const headers = await readSiteFileImageHeaders(keys).catch(() => undefined);
    if (!headers) return sizes;

    await Promise.all(Array.from(headers, async ([key, header]) => {
        const info = await sharp(header).metadata().catch(() => undefined);
        const size = info?.autoOrient;
        if (size?.width && size.height) sizes.set(key, size);
    }));
    return sizes;
}

export async function readArtworkImage(file: File) {
    if (file.size === 0 || file.size > 48 * 1024 * 1024) {
        throw new Error('Carica un’immagine di massimo 48 MB.');
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const metadata = await sharp(buffer).metadata();
    const format = metadata.format === 'heif' && metadata.compression === 'av1' ? 'avif' : metadata.format;
    if (!['jpeg', 'png', 'webp', 'gif', 'avif'].includes(format)) {
        throw new Error('Usa un’immagine JPEG, PNG, WebP, GIF o AVIF.');
    }
    return { buffer, extension: format === 'jpeg' ? 'jpg' : format };
}

export async function artworkImagePart(buffer: Buffer) {
    const image = await sharp(buffer).rotate().resize({
        width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true,
    }).jpeg({ quality: 85 }).toBuffer();
    return { inlineData: { data: image.toString('base64'), mimeType: 'image/jpeg' } };
}

export async function storedArtworkKey(imageUrl: string) {
    const key = siteFileKey(imageUrl);
    if (key?.startsWith('paintings/') && await siteFileExists(key)) return key;
}
