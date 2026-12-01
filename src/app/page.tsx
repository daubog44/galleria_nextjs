import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Gallery from '@/components/Gallery';
import { JsonLd } from '@/components/JsonLd';
import { GALLERY_PAGE_SIZE } from '@/lib/public-paths';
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
    const heading = seo?.h1 && seo.h1 !== 'Opere Uniche, Dipinti di Gianmi' ? seo.h1 : 'I dipinti di Gianmi';
    const introduction = seo?.subtitle && !seo.subtitle.startsWith('Percorsi pittorici istintivi ed ermetici:')
        ? seo.subtitle
        : 'La galleria d’arte online di Gianmario Ferrari, pittore di Borghetto Lodigiano.';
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
            <section id="opere" aria-labelledby="gallery-title" className="gallery-shell gallery-exhibition">
                <header className="gallery-intro gallery-index-heading">
                    <h1 id="gallery-title">{heading}</h1>
                    <p>{introduction}</p>
                </header>
                {data.length > 0 && (
                    <Gallery initialPaintings={data} initialHasMore={hasMore} pageSize={GALLERY_PAGE_SIZE} />
                )}
            </section>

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
