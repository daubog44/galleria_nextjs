import PublicPageHeading from '@/components/PublicPageHeading';
import React from 'react';
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { desc } from "drizzle-orm";
import { Metadata } from "next";
import { ArrowUpRight } from 'lucide-react';

import { absoluteUrl, getPageSeo, pageMetadata } from '@/lib/seo';
import { pressSources } from '@/lib/press-sources';
import { reviewPath } from '@/lib/public-paths';
import { JsonLd } from '@/components/JsonLd';
import { unstable_cache } from 'next/cache';
import ReviewsGrid from '@/components/ReviewsGrid';

const pressTitle = 'Gianmario Ferrari (Gianmi) | Mostre, critica e rassegna stampa';
const pressDescription = 'Leggi articoli e critiche su Gianmario Ferrari. Scopri le mostre di Gianmi nel Lodigiano, da Casalpusterlengo a Fombio.';

export async function generateMetadata(): Promise<Metadata> {
    const seo = await getPageSeo('reviews');
    return pageMetadata({
        path: '/stile',
        title: seo?.title && seo.title !== "Gianmario Ferrari (Gianmi) | Critica D'Arte e Recensioni Ufficiali."
            ? seo.title : pressTitle,
        description: seo?.description && seo.description !== "Leggi le recensioni ufficiali e la critica d'arte su Gianmario Ferrari (Gianmi). Analisi della sua pittura istintiva ed ermetica, fuori da correnti e movimenti."
            ? seo.description : pressDescription,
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
    const articles = [
        ...allReviews.flatMap(item => item.slug ? [{ name: item.title, url: absoluteUrl(reviewPath(item.slug)) }] : []),
        ...pressSources.map(({ title, url }) => ({ name: title, url })),
    ];

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        url: absoluteUrl('/stile'),
        inLanguage: 'it',
        name: seo?.h1 || 'Dicono di me',
        description: pressDescription,
        mainEntity: {
            '@type': 'ItemList',
            itemListElement: articles.map((item, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: item.name || undefined,
                url: item.url,
            }))
        }
    };

    return (
        <div className="gallery-page min-h-screen">
            <JsonLd data={jsonLd} />

            <div className="gallery-shell pb-20">
                <PublicPageHeading title={seo?.h1 || "Dicono di me"} subtitle={seo?.subtitle || seo?.description || "Recensioni, articoli e pensieri sulla mia arte raccolti nel tempo."} />
                <ReviewsGrid reviews={allReviews} />
                <section id="rassegna-stampa" aria-labelledby="press-title" className="gallery-rule mt-14 scroll-mt-24 border-t pt-8">
                    <h2 id="press-title" className="gallery-section-title">Rassegna stampa</h2>
                    <ul className="mt-6 max-w-3xl">
                        {pressSources.map(source => (
                            <li key={source.url} className="gallery-rule border-b">
                                <a href={source.url} className="group flex items-start justify-between gap-4 py-4">
                                    <div className="min-w-0">
                                        <p className="gallery-muted text-sm">{source.publication} · {source.year}</p>
                                        <h3 className="gallery-contact-label mt-1 group-hover:underline">{source.title}</h3>
                                        <p className="gallery-muted mt-2 max-w-prose">{source.description}</p>
                                    </div>
                                    <ArrowUpRight aria-hidden="true" size={18} className="gallery-accent mt-1 shrink-0" />
                                </a>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </div>
    );
}

