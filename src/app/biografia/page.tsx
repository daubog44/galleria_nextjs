import PublicPageHeading from '@/components/PublicPageHeading';


import Image from "next/image";
import Link from "next/link";
import { Metadata } from "next";
import { ArrowRight } from 'lucide-react';

import { db } from "@/db";
import { biography } from "@/db/schema";

import { absoluteUrl, artistIdentity, ARTIST_NAME, getPageSeo, pageMetadata, SITE_NAME } from '@/lib/seo';
import { getPublishedPress } from '@/lib/press-sources';
import { JsonLd } from '@/components/JsonLd';
import ReactMarkdown from 'react-markdown';

export async function generateMetadata(): Promise<Metadata> {
    const [seo, { imageUrl }] = await Promise.all([getPageSeo('biography'), getBiography()]);
    return pageMetadata({
        path: '/biografia',
        title: seo?.title || `Biografia di ${ARTIST_NAME} | ${SITE_NAME}`,
        description: seo?.description || 'Scopri la storia e il percorso artistico di Gianmario Ferrari, in arte Gianmi.',
        image: imageUrl,
    });
}

import { unstable_cache } from 'next/cache';

export const dynamic = 'force-static';

import { getBiographyContent } from '@/lib/sitedata';

const getBiography = unstable_cache(
    async () => {
        try {
            const bio = await db.select().from(biography).limit(1);
            let content = await getBiographyContent();

            // Fallback to DB if file empty/missing
            if (!content && bio.length > 0) {
                content = bio[0]?.content || "Biografia non disponibile.";
            } else if (!content) {
                content = "Biografia non disponibile.";
            }

            return {
                content: content,
                imageUrl: bio[0]?.imageUrl || "/sitedata/autore_foto.jpg"
            };
        } catch (error) {
            console.error("RUNTIME DB ERROR in Biography:", error);
            return {
                content: "Biografia non disponibile.",
                imageUrl: "/sitedata/autore_foto.jpg"
            };
        }
    },
    ['biography-data'],
    { tags: ['biography'] }
);

export default async function Biography() {
    const [{ content, imageUrl }, seo, press] = await Promise.all([getBiography(), getPageSeo('biography'), getPublishedPress()]);

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        url: absoluteUrl('/biografia'),
        inLanguage: 'it',
        mainEntity: {
            ...artistIdentity(),
            birthPlace: { '@type': 'Place', name: 'Borghetto Lodigiano, Lodi, Italia' },
            description: seo?.description || 'Biografia dell\'artista',
            image: absoluteUrl(imageUrl),
            subjectOf: press.map(source => ({
                '@type': 'CreativeWork',
                name: source.title,
                url: source.url,
                publisher: { '@type': 'Organization', name: source.publication },
            })),
        }
    };

    return (
        <div className="gallery-page min-h-screen">
            <JsonLd data={jsonLd} />

            <div className="gallery-shell pb-20">
                <PublicPageHeading title={seo?.h1 || "Biografia"} subtitle={seo?.subtitle} />
                <div className="flex flex-col md:flex-row gap-12 lg:gap-20 items-start">
                    {/* Image Column */}
                    <div className="w-full md:w-5/12 lg:w-4/12">
                        <div className="gallery-mat relative aspect-[3/4] overflow-hidden">
                            <Image
                                src={imageUrl}
                                alt={seo?.imageAltText || 'Ritratto di Gianmario Ferrari, in arte Gianmi'}
                                fill
                                className="object-cover"
                                sizes="(max-width: 768px) 100vw, 33vw"
                                priority
                            />
                        </div>
                    </div>

                    {/* Content Column */}
                    <div className="w-full md:w-7/12 lg:w-8/12">
                        <div className="gallery-prose prose prose-lg leading-relaxed font-sans">
                            <ReactMarkdown>{content}</ReactMarkdown>
                        </div>

                        <div className="gallery-rule mt-12 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-6">
                            <Link href="/contatti" className="gallery-primary-link">
                                Contattami
                                <ArrowRight aria-hidden="true" size={17} />
                            </Link>
                            <Link href="/#lodigiano" className="gallery-text-link">Gianmi e il Lodigiano</Link>
                            <Link href="/stile#rassegna-stampa" className="gallery-text-link">Mostre e rassegna stampa</Link>
                            <Link href="/acquista-quadri#purchase-style" className="gallery-text-link">La pittura ermetica di Gianmi</Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
