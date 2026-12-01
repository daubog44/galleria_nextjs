import PublicPageHeading from '@/components/PublicPageHeading';
import React from 'react';
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { desc } from "drizzle-orm";
import { Metadata } from "next";

import { absoluteUrl, getPageSeo, pageMetadata, SITE_NAME } from '@/lib/seo';
import { reviewPath } from '@/lib/public-paths';
import { JsonLd } from '@/components/JsonLd';
import { unstable_cache } from 'next/cache';
import ReviewsGrid from '@/components/ReviewsGrid';

export async function generateMetadata(): Promise<Metadata> {
    const seo = await getPageSeo('reviews');
    return pageMetadata({
        path: '/stile',
        title: seo?.title || `Recensioni e articoli | ${SITE_NAME}`,
        description: seo?.description || 'Recensioni, articoli e critiche sulla pittura di Gianmario Ferrari, in arte Gianmi.',
    });
}

export const dynamic = 'force-static';

const getReviews = unstable_cache(
    async () => {
        try {
            return await db.select().from(reviews).orderBy(desc(reviews.id));
        } catch (error) {
            console.warn("Database connection failed in Style page (expected during build):", error);
            return [];
        }
    },
    ['reviews-list'],
    { tags: ['style'] }
);

export default async function StylePage() {

    const allReviews = await getReviews();
    const seo = await getPageSeo('reviews');

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        url: absoluteUrl('/stile'),
        inLanguage: 'it',
        name: seo?.title || 'Dicono di me',
        description: seo?.description || 'Recensioni e articoli',
        mainEntity: {
            '@type': 'ItemList',
            itemListElement: allReviews.filter(item => item.slug).map((item, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: item.title || undefined,
                url: item.slug ? absoluteUrl(reviewPath(item.slug)) : undefined,
            }))
        }
    };

    return (
        <div className="gallery-page min-h-screen">
            <JsonLd data={jsonLd} />

            <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
                <PublicPageHeading title={seo?.h1 || "Dicono di me"} subtitle={seo?.subtitle || seo?.description || "Recensioni, articoli e pensieri sulla mia arte raccolti nel tempo."} />
                <ReviewsGrid reviews={allReviews} />
            </div>
        </div>
    );
}

