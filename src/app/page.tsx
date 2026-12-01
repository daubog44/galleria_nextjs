import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import Gallery from '@/components/Gallery';
import { JsonLd } from '@/components/JsonLd';
import { GALLERY_PAGE_SIZE, paintingPath } from '@/lib/public-paths';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { absoluteUrl, ARTIST_NAME, getPageSeo, pageMetadata, SITE_NAME } from '@/lib/seo';
import { getPaintings } from './actions';

const defaultDescription = 'Scopri i dipinti di Gianmario Ferrari, in arte Gianmi, le recensioni e il suo percorso artistico.';

export async function generateMetadata() {
    const [seo, { data }] = await Promise.all([getPageSeo('home'), getPaintings(1, GALLERY_PAGE_SIZE)]);
    return pageMetadata({
        path: '/',
        title: seo?.title || SITE_NAME + ' | Dipinti di ' + ARTIST_NAME,
        description: seo?.description || defaultDescription,
        image: data[0]?.imageUrl,
    });
}

export default async function Home() {
    const [{ data, hasMore }, seo] = await Promise.all([getPaintings(1, GALLERY_PAGE_SIZE), getPageSeo('home')]);
    const [featured, ...initialPaintings] = data;
    const featuredTitle = featured ? paintingDisplayTitle(featured) : '';
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        description: seo?.description || defaultDescription,
        url: absoluteUrl('/'),
        inLanguage: 'it',
        creator: { '@type': 'Person', '@id': absoluteUrl('/biografia#artista'), name: ARTIST_NAME, alternateName: 'Gianmi' },
    };

    return (
        <div className="gallery-page min-h-screen">
            <JsonLd data={jsonLd} />
            <section className="gallery-hero mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="gallery-intro">
                    <h1>{seo?.h1 || seo?.title || 'I dipinti di Gianmi'}</h1>
                    <p>{seo?.subtitle || seo?.description || defaultDescription}</p>
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                        {initialPaintings.length > 0 && (
                            <a className="gallery-primary-link" href="#opere">
                                Esplora le opere <ArrowDown aria-hidden="true" size={17} />
                            </a>
                        )}
                        <Link className="gallery-text-link" href="/biografia">
                            Biografia <ArrowUpRight aria-hidden="true" size={17} />
                        </Link>
                    </div>
                </div>
                {featured && (
                    <Link href={paintingPath(featured)} scroll={false} className="gallery-feature">
                        <div className="gallery-feature-image">
                            <Image
                                src={featured.imageUrl}
                                alt={featured.seoAltText || featuredTitle}
                                fill
                                sizes="(max-width: 767px) 90vw, 48vw"
                                className="object-contain"
                                preload
                            />
                        </div>
                        <span className="gallery-feature-caption">
                            <span>{featuredTitle}</span>
                            <span className="inline-flex shrink-0 items-center gap-2 text-sm font-medium">
                                Vedi opera <ArrowUpRight aria-hidden="true" size={18} />
                            </span>
                        </span>
                    </Link>
                )}
            </section>

            {initialPaintings.length > 0 && (
                <section id="opere" aria-labelledby="opere-title" className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-20 sm:px-6 lg:px-8">
                    <div className="gallery-rule mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t pt-5">
                        <div>
                            <h2 id="opere-title" className="gallery-section-title">Le opere</h2>
                            <p className="gallery-catalog-note">Apri un quadro per vederlo in un interno 3D o chiedere all’artista disponibilità e prezzo.</p>
                        </div>
                        {hasMore && <Link className="gallery-text-link" href="/opere/2">Sfoglia il catalogo per pagine</Link>}
                    </div>
                    <Gallery initialPaintings={initialPaintings} initialHasMore={hasMore} pageSize={GALLERY_PAGE_SIZE} />
                </section>
            )}
        </div>
    );
}
