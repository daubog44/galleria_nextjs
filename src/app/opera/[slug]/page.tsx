import { cache } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import type { Metadata } from 'next';
import { getPainting } from '@/app/actions';
import PaintingDetail from '@/components/PaintingDetail';
import { JsonLd } from '@/components/JsonLd';
import { db } from '@/db';
import { paintings } from '@/db/schema';
import { paintingPath } from '@/lib/public-paths';
import { paintingDisplayTitle, paintingSearchTitle } from '@/lib/painting-title';
import { publicPaintingPrice } from '@/lib/painting-commerce';
import { absoluteUrl, ARTIST_NAME, pageMetadata, paintingDescription, publicImageUrl, SITE_NAME } from '@/lib/seo';

const getPublicPainting = cache(getPainting);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const painting = await getPublicPainting(slug);
    if (!painting) return {};

    return pageMetadata({
        path: paintingPath(painting),
        title: paintingSearchTitle(painting),
        description: painting.seoDescription?.trim() || paintingDescription(painting) || "Dipinto di Gianmario Ferrari nella Galleria Gianmi.",
        image: painting.imageUrl,
        imageAlt: painting.seoAltText?.trim() || paintingDisplayTitle(painting),
    });
}

export async function generateStaticParams() {
    const allPaintings = await db.select({ id: paintings.id, slug: paintings.slug }).from(paintings);
    const slugs = new Set(allPaintings.flatMap(painting => [String(painting.id), painting.slug || String(painting.id)]));
    return [...slugs].map(slug => ({ slug }));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const painting = await getPublicPainting(slug);
    if (!painting) notFound();

    const path = paintingPath(painting);
    if (path !== '/opera/' + encodeURIComponent(slug)) permanentRedirect(path);

    const url = absoluteUrl(path);
    const image = publicImageUrl(painting.imageUrl);
    const name = paintingDisplayTitle(painting);
    const artwork = {
        '@context': 'https://schema.org',
        '@type': 'VisualArtwork',
        '@id': url + '#opera',
        name,
        description: paintingDescription(painting),
        image,
        url,
        creator: { '@type': 'Person', '@id': absoluteUrl('/biografia#artista'), name: ARTIST_NAME, alternateName: 'Gianmi' },
        ...(painting.width && painting.height ? { width: `${painting.width} cm`, height: `${painting.height} cm` } : {}),
    };
    const price = publicPaintingPrice(painting.price);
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
            <JsonLd data={breadcrumb} />
            {!painting.sold && price !== null && image && <JsonLd data={{
                '@context': 'https://schema.org',
                '@type': 'Product',
                name,
                description: artwork.description,
                image,
                url,
                offers: {
                    '@type': 'Offer',
                    price: price.toFixed(2),
                    priceCurrency: 'EUR',
                    availability: 'https://schema.org/InStock',
                    url,
                    seller: { '@type': 'Organization', name: SITE_NAME },
                },
            }} />}
            <PaintingDetail painting={painting} />
        </>
    );
}
