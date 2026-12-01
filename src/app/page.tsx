import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import Gallery from '@/components/Gallery';
import { JsonLd } from '@/components/JsonLd';
import { GALLERY_PAGE_SIZE, paintingPath } from '@/lib/public-paths';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { absoluteUrl, ARTIST_NAME, getPageSeo, pageMetadata, SITE_NAME } from '@/lib/seo';
import { getPaintings } from './actions';

const localTitle = 'Galleria d’arte online nel Lodigiano | Gianmi';
const defaultDescription = 'Scopri la galleria d’arte online di Gianmario Ferrari, pittore di Borghetto Lodigiano. Guarda i dipinti e chiedi disponibilità direttamente all’artista.';
const legacyTitle = "Gianmario Ferrari (Gianmi) Pittore | Galleria d'Arte Ufficiale";

export async function generateMetadata() {
    const [seo, { data }] = await Promise.all([getPageSeo('home'), getPaintings(1, GALLERY_PAGE_SIZE)]);
    return pageMetadata({
        path: '/',
        title: seo?.title && seo.title !== legacyTitle ? seo.title : localTitle,
        description: seo?.description || defaultDescription,
        image: data[0]?.imageUrl,
        imageAlt: data[0] ? data[0].seoAltText || paintingDisplayTitle(data[0]) : undefined,
    });
}

export default async function Home() {
    const [{ data, hasMore }, seo] = await Promise.all([getPaintings(1, GALLERY_PAGE_SIZE), getPageSeo('home')]);
    const [featured, ...initialPaintings] = data;
    const featuredTitle = featured ? paintingDisplayTitle(featured) : '';
    const heading = seo?.h1 && seo.h1 !== 'Opere Uniche, Dipinti di Gianmi' ? seo.h1 : 'I dipinti di Gianmi';
    const introduction = seo?.subtitle && !seo.subtitle.startsWith('Percorsi pittorici istintivi ed ermetici:')
        ? seo.subtitle
        : 'Gianmario Ferrari, pittore di Borghetto Lodigiano. Esplora la sua galleria d’arte online.';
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
            <section className="gallery-hero gallery-shell">
                <div className="gallery-intro">
                    <h1>{heading}</h1>
                    <p>{introduction}</p>
                </div>
                {featured && (
                    <Link href={paintingPath(featured)} scroll={false} className="gallery-feature">
                        <div className="gallery-feature-image" style={{ aspectRatio: featured.imageSize
                            ? featured.imageSize.width / featured.imageSize.height
                            : undefined }}>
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
                <div className="gallery-hero-actions">
                    {initialPaintings.length > 0 && (
                        <a className="gallery-primary-link" href="#opere">
                            Esplora le opere <ArrowDown aria-hidden="true" size={17} />
                        </a>
                    )}
                    <Link className="gallery-text-link" href="/biografia">
                        Biografia <ArrowUpRight aria-hidden="true" size={17} />
                    </Link>
                </div>
            </section>

            {initialPaintings.length > 0 && (
                <section id="opere" aria-labelledby="opere-title" className="gallery-shell gallery-exhibition">
                    <div className="gallery-exhibition-heading">
                        <div>
                            <h2 id="opere-title" className="gallery-section-title">Le opere</h2>
                            <p className="gallery-catalog-note">Apri un quadro per vederlo in un interno 3D o chiedere all’artista disponibilità e prezzo.</p>
                        </div>
                        {hasMore && <Link className="gallery-text-link" href="/opere/2">Sfoglia il catalogo per pagine</Link>}
                    </div>
                    <Gallery initialPaintings={initialPaintings} initialHasMore={hasMore} pageSize={GALLERY_PAGE_SIZE} />
                </section>
            )}
            <section id="lodigiano" aria-labelledby="lodigiano-title" className="gallery-shell gallery-local">
                <h2 id="lodigiano-title" className="gallery-section-title">Gianmi e il Lodigiano</h2>
                <div>
                    <p>Galleria Gianmi raccoglie i dipinti di Gianmario Ferrari, nato a Borghetto Lodigiano. Il suo percorso si intreccia con quello delle arti visive nella provincia di Lodi. Nel 2014 ha presentato la mostra <em>Oltre il muro</em> al Cesaris di Casalpusterlengo.</p>
                    <div className="gallery-local-links">
                        <Link href="/biografia" className="gallery-text-link">Il percorso dell’artista <ArrowUpRight aria-hidden="true" size={17} /></Link>
                        <Link href="/stile/oltre-il-muro-della-cronaca" className="gallery-text-link">Leggi di «Oltre il muro» <ArrowUpRight aria-hidden="true" size={17} /></Link>
                    </div>
                </div>
            </section>
        </div>
    );
}
