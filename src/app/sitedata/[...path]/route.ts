
import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import sharp from 'sharp';
import { databaseSiteFiles, readSiteFile, validSiteFileKey } from '@/lib/site-files';

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ path: string[] }> }
) {
    const { path: pathSegments } = await params;

    const key = pathSegments.join('/');
    if (!validSiteFileKey(key)) return new NextResponse('Forbidden', { status: 403 });

    try {
        const fileBuffer = await readSiteFile(key);
        if (!fileBuffer) return new NextResponse('Not Found', { status: 404 });

        // Determine content type
        const ext = path.extname(key).toLowerCase();
        let contentType = 'application/octet-stream';
        if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';
        if (ext === '.png') contentType = 'image/png';
        if (ext === '.gif') contentType = 'image/gif';
        if (ext === '.webp') contentType = 'image/webp';
        if (ext === '.avif') contentType = 'image/avif';
        if (ext === '.svg') contentType = 'image/svg+xml';
        if (ext === '.txt' || ext === '.md') contentType = 'text/plain; charset=utf-8';

        // Keep large originals for exports while serving a browser-sized image from the function.
        const resize = databaseSiteFiles && contentType.startsWith('image/') && ext !== '.svg' && fileBuffer.length > 4 * 1024 * 1024;
        const content = resize ? await sharp(fileBuffer).rotate()
            .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
            .jpeg({ quality: 84 }).toBuffer() : fileBuffer;
        if (resize) contentType = 'image/jpeg';

        return new NextResponse(new Uint8Array(content), {
            headers: {
                'Content-Type': contentType,
                ...(ext === '.md' ? { 'X-Robots-Tag': 'noindex' } : {}),
                'Cache-Control': key.startsWith('paintings/')
                    ? 'public, max-age=31536000, immutable'
                    : 'public, max-age=3600',
                // Keep artwork photos in Netlify's durable CDN cache, so repeated requests never reach the function.
                ...(key.startsWith('paintings/') ? { 'Netlify-CDN-Cache-Control': 'public, durable, max-age=31536000, immutable' } : {}),
            },
        });
    } catch (error) {
        console.error('Error serving file:', error);
        return new NextResponse('Internal Server Error', { status: 500 });
    }
}
