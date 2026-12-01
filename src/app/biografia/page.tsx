import PublicPageHeading from '@/components/PublicPageHeading';


import Image from "next/image";
import Link from "next/link";
import { Metadata } from "next";
import { ArrowRight } from 'lucide-react';

import { db } from "@/db";
import { biography } from "@/db/schema";

import { absoluteUrl, ARTIST_NAME, getPageSeo, pageMetadata, SITE_NAME } from '@/lib/seo';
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
    const { content, imageUrl } = await getBiography();
    const seo = await getPageSeo('biography');

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        url: absoluteUrl('/biografia'),
        inLanguage: 'it',
        mainEntity: {
            '@type': 'Person',
            '@id': absoluteUrl('/biografia#artista'),
            name: ARTIST_NAME,
            alternateName: 'Gianmi',
            description: seo?.description || 'Biografia dell\'artista',
            image: absoluteUrl(imageUrl),
            url: absoluteUrl('/biografia'),
        }
    };

    return (
        <div className="gallery-page min-h-screen">
            <JsonLd data={jsonLd} />

            <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
                <PublicPageHeading title={seo?.h1 || "Biografia"} subtitle={seo?.subtitle} />
                <div className="flex flex-col md:flex-row gap-12 lg:gap-20 items-start">
                    {/* Image Column */}
                    <div className="w-full md:w-5/12 lg:w-4/12 relative group">
                        <div className="absolute -inset-4 bg-amber-100/50 dark:bg-amber-900/10 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                        <div className="relative aspect-[3/4] bg-white dark:bg-neutral-800 rounded-lg overflow-hidden shadow-2xl shadow-stone-200/50 dark:shadow-black/50 border border-stone-100 dark:border-white/5 transform transition-transform duration-500 hover:scale-[1.02]">
                            <Image
                                src={imageUrl}
                                alt={seo?.imageAltText || 'Ritratto di Gianmario Ferrari, in arte Gianmi'}
                                fill
                                className="object-cover"
                                sizes="(max-width: 768px) 100vw, 33vw"
                                priority
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                        </div>
                    </div>

                    {/* Content Column */}
                    <div className="w-full md:w-7/12 lg:w-8/12">
                        <div className="prose prose-stone dark:prose-invert prose-lg md:prose-xl leading-relaxed text-stone-800 dark:text-stone-200 font-sans">
                            <ReactMarkdown>{content}</ReactMarkdown>
                        </div>

                        <div className="mt-16 pt-8 border-t border-stone-200 dark:border-white/10">
                            <Link href="/contatti" className="gallery-primary-link">
                                Contattami
                                <ArrowRight aria-hidden="true" size={17} />
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
