import { unstable_cache } from 'next/cache';
import { permanentRedirect } from 'next/navigation';
import sharp from 'sharp';
import { getPainting } from '@/app/actions';
import { socialArtworkSize } from '@/lib/painting-seo';
import { paintingPath } from '@/lib/public-paths';
import { readSiteFile, siteFileKey } from '@/lib/site-files';

export const runtime = 'nodejs';

const renderImage = unstable_cache(async (key: string) => {
    const source = await readSiteFile(key);
    if (!source) return null;
    const { width, height } = socialArtworkSize;
    const background = '#eee8dd';
    return sharp(source).rotate().flatten({ background })
        .resize({ width: width - 72, height: height - 64, fit: 'contain', background })
        .extend({ top: 32, bottom: 32, left: 36, right: 36, background })
        .jpeg({ quality: 87 }).toBuffer().then(image => image.toString('base64'));
}, ['social-artwork-jpeg'], { tags: ['paintings'], revalidate: 86400 });

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const painting = await getPainting(slug);
    if (!painting) return new Response(null, { status: 404 });
    const path = paintingPath(painting);
    if (path !== '/opera/' + encodeURIComponent(slug)) permanentRedirect(path + '/anteprima.jpg');

    const key = siteFileKey(painting.imageUrl);
    const image = key && await renderImage(key);
    if (!image) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(Buffer.from(image, 'base64')), {
        headers: {
            'Content-Type': 'image/jpeg',
            'Cache-Control': 'public, max-age=3600',
        },
    });
}
