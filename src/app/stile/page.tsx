import PublicPageHeading from '@/components/PublicPageHeading';
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { desc } from "drizzle-orm";
import { Metadata } from "next";
import { ArrowDown } from 'lucide-react';

import { absoluteUrl, getPageSeo, pageMetadata } from '@/lib/seo';
import { getPublishedPress } from '@/lib/press-sources';
import { reviewPath } from '@/lib/public-paths';
import { JsonLd } from '@/components/JsonLd';
import { unstable_cache } from 'next/cache';
import ReviewsGrid from '@/components/ReviewsGrid';
import PressCollection from '@/components/PressCollection';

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

    const [allReviews, seo, press] = await Promise.all([getReviews(), getPageSeo('reviews'), getPublishedPress()]);
    const articles = [
        ...press.map(({ title, url }) => ({ name: title, url })),
        ...allReviews.flatMap(item => item.slug ? [{ name: item.title, url: absoluteUrl(reviewPath(item.slug)) }] : []),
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

            <div className="gallery-shell press-page pb-20">
                <PublicPageHeading title={seo?.h1 || 'Dicono di me'}
                    subtitle={seo?.subtitle || 'Articoli, mostre e letture critiche sulla pittura di Gianmario Ferrari nel Lodigiano.'} />
                {press.length > 0 && allReviews.length > 0 && (
                    <nav className="press-index" aria-label="In questa pagina">
                        <a href="#rassegna-stampa" className="gallery-text-link">Rassegna stampa <ArrowDown aria-hidden="true" size={15} /></a>
                        <a href="#testi-critici" className="gallery-text-link">Testi critici <ArrowDown aria-hidden="true" size={15} /></a>
                    </nav>
                )}
                <div id={press.length === 0 ? 'rassegna-stampa' : undefined}>
                    <PressCollection entries={press} />
                </div>
                {allReviews.length > 0 && (
                    <section id="testi-critici" className="press-section" aria-labelledby="critical-title">
                        <h2 id="critical-title" className="press-section-title">Testi critici</h2>
                        <ReviewsGrid reviews={allReviews} />
                    </section>
                )}
                {press.length === 0 && allReviews.length === 0 && <p className="gallery-muted">Gli articoli saranno pubblicati qui.</p>}
            </div>
        </div>
    );
}

