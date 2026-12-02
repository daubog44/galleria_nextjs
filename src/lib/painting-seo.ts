import { cache } from 'react';
import { getPainting } from '@/app/actions';
import { artworkStatus } from './painting-commerce';
import { paintingPath } from './public-paths';
import { paintingDisplayTitle, paintingSearchTitle } from './painting-title';
import { absoluteUrl, configuredPaintingDescription, pageMetadata, paintingDescription } from './seo';
import { siteFileKey } from './site-files';

export const getPublicPainting = cache(getPainting);

export const socialArtworkSize = { width: 1200, height: 630 };

export async function paintingMetadata({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const painting = await getPublicPainting(slug);
    if (!painting) return {};
    const path = paintingPath(painting);
    const status = artworkStatus(painting);
    const description = configuredPaintingDescription(painting.seoDescription) || paintingDescription(painting)
        || `«${paintingDisplayTitle(painting)}», dipinto di Gianmario Ferrari, in arte Gianmi. Scheda dell’opera su Galleria Gianmi.`;
    const availability = status === 'available' ? ' Opera disponibile. Contatta direttamente l’artista per acquistarla.'
        : status === 'commission' ? ' Per una commissione, contatta direttamente l’artista.' : '';
    const imageAlt = painting.seoAltText?.trim() || paintingDisplayTitle(painting);
    const socialImage = siteFileKey(painting.imageUrl) ? absoluteUrl(path + '/anteprima.jpg') : null;
    const metadata = pageMetadata({
        path, title: paintingSearchTitle(painting), description: description + availability,
        image: socialImage || painting.imageUrl, imageAlt,
    });
    metadata.robots = { 'max-image-preview': 'large' };

    if (socialImage) metadata.openGraph = {
        ...metadata.openGraph,
        images: [{ url: socialImage, alt: imageAlt, ...socialArtworkSize, type: 'image/jpeg' }],
    };
    return metadata;
}
