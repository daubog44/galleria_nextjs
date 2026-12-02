import { notFound, permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import PaintingDetail from '@/components/PaintingDetail';
import PaintingCard from '@/components/PaintingCard';
import { getRelatedPaintings } from '@/app/actions';
import { galleryPainting } from '@/lib/gallery-page';
import { JsonLd } from '@/components/JsonLd';
import { db } from '@/db';
import { paintings } from '@/db/schema';
import { paintingPath } from '@/lib/public-paths';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { artworkMeasurements, artworkStatus, publicPrice } from '@/lib/painting-commerce';
import { absoluteUrl, ARTIST_NAME, paintingDescription, publicImageUrl } from '@/lib/seo';

import { getPublicPainting, paintingMetadata } from '@/lib/painting-seo';

export const generateMetadata = paintingMetadata;

export async function generateStaticParams() {
    const allPaintings = await db.select({ id: paintings.id, slug: paintings.slug }).from(paintings);
    const slugs = new Set(allPaintings.flatMap(painting => [String(painting.id), painting.slug || String(painting.id)]));
    return [...slugs].map(slug => ({ slug }));
}

// A public price becomes a schema.org offer, so search engines can show it.
function offer(painting: Parameters<typeof publicPrice>[0] & { sold?: boolean | null; acquisitionStatus?: string | null }, url: string) {
    const price = publicPrice(painting);
    const status = artworkStatus(painting);
    if (!price.amount || status === 'sold' || status === 'private_collection') return {};
    return {
        offers: {
            '@type': 'Offer',
            url,
            priceCurrency: 'EUR',
            ...(price.mode === 'fixed'
                ? { price: price.amount }
                : { priceSpecification: { '@type': 'PriceSpecification', minPrice: price.amount, priceCurrency: 'EUR' } }),
            availability: status === 'available' ? 'https://schema.org/InStock' : 'https://schema.org/LimitedAvailability',
        },
    };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const painting = await getPublicPainting(slug);
    if (!painting) notFound();

    const path = paintingPath(painting);
    if (path !== '/opera/' + encodeURIComponent(slug)) permanentRedirect(path);

    const related = await getRelatedPaintings(painting.id, 3);
    const url = absoluteUrl(path);
    const image = publicImageUrl(painting.imageUrl);
    const name = paintingDisplayTitle(painting);
    const dimensions = artworkMeasurements(painting.width, painting.height);
    const artwork = {
        '@context': 'https://schema.org',
        '@type': 'VisualArtwork',
        '@id': url + '#opera',
        name,
        description: paintingDescription(painting),
        image,
        url,
        creator: { '@type': 'Person', '@id': absoluteUrl('/biografia#artista'), name: ARTIST_NAME, alternateName: 'Gianmi' },
        ...(dimensions ? {
            width: { '@type': 'QuantitativeValue', value: dimensions.width, unitCode: 'CMT' },
            height: { '@type': 'QuantitativeValue', value: dimensions.height, unitCode: 'CMT' },
        } : {}),
        dateCreated: painting.year ? String(painting.year) : undefined,
        artMedium: painting.medium || undefined,
        artworkSurface: painting.support || undefined,
        ...offer(painting, url),
    };
    const artworkPage = {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        url,
        name,
        inLanguage: 'it',
        mainEntity: { '@id': artwork['@id'] },
        primaryImageOfPage: image,
    };
    const breadcrumb = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Galleria', item: absoluteUrl('/') },
            { '@type': 'ListItem', position: 2, name, item: url },
        ],
    };

    return (
        <>
            <JsonLd data={artwork} />
            <JsonLd data={artworkPage} />
            <JsonLd data={breadcrumb} />
            <PaintingDetail painting={painting} />
            {related.length > 0 && (
                <section className="gallery-shell artwork-related" aria-labelledby="related-title">
                    <div className="artwork-related-heading">
                        <h2 id="related-title" className="gallery-section-title">Opere con colori affini</h2>
                        <Link href="/" className="gallery-text-link">Tutta la galleria</Link>
                    </div>
                    <ul className="artwork-related-list" role="list">
                        {related.map(work => (
                            <li key={work.id}><PaintingCard painting={galleryPainting(work)} headingLevel="h3" /></li>
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
}
