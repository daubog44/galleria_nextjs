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
import { artworkMeasurements, artworkStatus } from '@/lib/painting-commerce';
import { absoluteUrl, ARTIST_NAME, pageMetadata, paintingDescription, publicImageUrl } from '@/lib/seo';

const getPublicPainting = cache(getPainting);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const painting = await getPublicPainting(slug);
    if (!painting) return {};
    const status = artworkStatus(painting);
    const description = painting.seoDescription?.trim() || paintingDescription(painting) || 'Dipinto di Gianmario Ferrari nella Galleria Gianmi.';
    const availability = status === 'available' ? ' Opera disponibile. Contatta direttamente l’artista per acquistarla.'
        : status === 'commission' ? ' Per una commissione, contatta direttamente l’artista.' : '';

    return pageMetadata({
        path: paintingPath(painting),
        title: paintingSearchTitle(painting),
        description: description + availability,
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
            <JsonLd data={breadcrumb} />
            <PaintingDetail painting={painting} />
        </>
    );
}
