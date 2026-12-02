import PublicPageHeading from '@/components/PublicPageHeading';


import Image from "next/image";
import Link from "next/link";
import { Metadata } from "next";
import { ArrowRight, ArrowUpRight } from 'lucide-react';

import { db } from "@/db";
import { biography } from "@/db/schema";

import { absoluteUrl, artistIdentity, getPageSeo, pageMetadata } from '@/lib/seo';
import { getPublishedPress } from '@/lib/press-sources';
import { criticalNotes, exhibitions } from '@/lib/artist-profile';
import { getPaintingCount } from '@/app/actions';
import { JsonLd } from '@/components/JsonLd';
import ArtQuote from '@/components/ArtQuote';
import { getAppearance } from '@/lib/appearance-server';
import { drawnFramePath } from '@/lib/drawn-frame';
import ReactMarkdown from 'react-markdown';

const legacyTitle = 'Gianmario Ferrari (Gianmi) – Pittore Autodidatta e Pittura Ermetica';
const legacyHeading = 'Biografia Gianmi';

function biographyTitle(value?: string | null) {
    const title = value?.trim();
    return !title || title === legacyTitle ? `Gianmario Ferrari (Gianmi), pittore | Biografia` : title;
}

function biographyHeading(value?: string | null) {
    const heading = value?.trim();
    return !heading || heading === legacyHeading ? 'Gianmario Ferrari, in arte Gianmi' : heading;
}

export async function generateMetadata(): Promise<Metadata> {
    const [seo, { imageUrl }] = await Promise.all([getPageSeo('biography'), getBiography()]);
    return pageMetadata({
        path: '/biografia',
        title: biographyTitle(seo?.title),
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
    const appearance = await getAppearance();
    const [{ content, imageUrl }, seo, press, total] = await Promise.all([
        getBiography(), getPageSeo('biography'), getPublishedPress(), getPaintingCount().catch(() => null),
    ]);

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        url: absoluteUrl('/biografia'),
        inLanguage: 'it',
        mainEntity: {
            ...artistIdentity(),
            birthDate: '1956',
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
                <PublicPageHeading title={biographyHeading(seo?.h1)} subtitle={seo?.subtitle} />
                <div className="flex flex-col md:flex-row gap-12 lg:gap-20 items-start">
                    {/* Image Column */}
                    <div className="w-full md:w-5/12 lg:w-4/12">
                        <div className="gallery-mat relative aspect-[3/4]">
                            <Image
                                src={imageUrl}
                                alt={seo?.imageAltText || 'Ritratto di Gianmario Ferrari, in arte Gianmi'}
                                fill
                                className="object-cover"
                                sizes="(max-width: 768px) 100vw, 33vw"
                                priority
                            />
                            <svg className="drawn-frame" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                                <path d={drawnFramePath(1956)} />
                            </svg>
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

                <section className="artist-section" aria-labelledby="artist-exhibitions">
                    <h2 id="artist-exhibitions" className="gallery-section-title">Mostre</h2>
                    <ol className="artist-timeline">
                        {exhibitions.map(exhibition => (
                            <li key={exhibition.year + exhibition.title}>
                                <span className="artist-timeline-year">{exhibition.year}</span>
                                <div>
                                    <h3>{exhibition.title}</h3>
                                    <p>{exhibition.kind === 'mostra' ? exhibition.venue : `Mostra ${exhibition.kind}, ${exhibition.venue}`}</p>
                                    {exhibition.detail && <p>{exhibition.detail}</p>}
                                    <a href={exhibition.source.url} className="artist-source">Fonte: {exhibition.source.label}</a>
                                </div>
                            </li>
                        ))}
                    </ol>
                </section>

                {appearance.quotes && <ArtQuote name="klee" />}

                <section className="artist-section" aria-labelledby="artist-critics">
                    <h2 id="artist-critics" className="gallery-section-title">Cosa scrive la critica</h2>
                    <div className="artist-quotes">
                        {criticalNotes.map(note => (
                            <figure key={note.href}>
                                <blockquote>«{note.quote}»</blockquote>
                                <figcaption>
                                    {note.external
                                        ? <a href={note.href} className="gallery-text-link">{note.author} <ArrowUpRight aria-hidden="true" size={15} /></a>
                                        : <Link href={note.href} className="gallery-text-link">{note.author}</Link>}
                                    <span>{note.context}</span>
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                </section>

                <section className="artist-section artist-works" aria-labelledby="artist-works">
                    <h2 id="artist-works" className="gallery-section-title">Le opere</h2>
                    <p>
                        {total ? `Il catalogo online raccoglie ${total} dipinti di Gianmi` : 'Il catalogo online raccoglie i dipinti di Gianmi'}: composizioni geometriche,
                        opere astratte e figurative in cui corpi e oggetti vengono scomposti in volumi, contorni e colori puri.
                        Per ogni quadro puoi chiedere direttamente all’artista prezzo e disponibilità, o concordare una visita in studio a Borghetto Lodigiano.
                    </p>
                    <div className="gallery-local-links">
                        <Link href="/" className="gallery-primary-link">Guarda le opere <ArrowRight aria-hidden="true" size={17} /></Link>
                        <Link href="/acquista-quadri" className="gallery-text-link">Come acquistare un quadro</Link>
                        <Link href="/opere" className="gallery-text-link">Indice dei dipinti</Link>
                    </div>
                </section>
            </div>
        </div>
    );
}
