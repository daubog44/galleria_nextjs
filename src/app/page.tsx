import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Gallery from '@/components/Gallery';
import HeroContours from '@/components/HeroContours';
import InkRule from '@/components/InkRule';
import WallLight from '@/components/WallLight';
import { getColourOptions } from '@/components/ColourChips';
import { getFormatOptions } from '@/lib/artwork-formats';
import ArtQuote from '@/components/ArtQuote';
import { JsonLd } from '@/components/JsonLd';
import { withPalettes } from '@/lib/gallery-palette';
import { getAppearance } from '@/lib/appearance-server';
import { GALLERY_PAGE_SIZE } from '@/lib/public-paths';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { absoluteUrl, ARTIST_NAME, getPageSeo, pageMetadata, SITE_NAME } from '@/lib/seo';
import { getPaintingCount, getPaintings } from './actions';

const localTitle = `${SITE_NAME} | Dipinti di Gianmario Ferrari nel Lodigiano`;
const defaultDescription = 'Galleria Gianmi raccoglie i quadri originali di Gianmario Ferrari, pittore di Borghetto Lodigiano. Sfoglia le opere e chiedi disponibilità o una visita in studio.';
const legacyTitle = "Gianmario Ferrari (Gianmi) Pittore | Galleria d'Arte Ufficiale";
const previousDefaultTitle = 'Galleria d’arte online nel Lodigiano | Gianmi';
const legacyDescription = 'Scopri la pittura ermetica e istintiva di Gianmario Ferrari (Gianmi), artista autodidatta di Borghetto Lodigiano. Esplora la galleria ufficiale delle sue opere più recenti.';

function homeDescription(description?: string | null) {
    return description && description !== legacyDescription ? description : defaultDescription;
}

function homeTitle(value?: string | null) {
    const title = value?.trim();
    if (!title || title === legacyTitle || title === previousDefaultTitle) return localTitle;
    if (title.toLowerCase().includes(SITE_NAME.toLowerCase())) return title;
    return `${SITE_NAME} | ${title}`;
}

export async function generateMetadata() {
    const [seo, { data }] = await Promise.all([getPageSeo('home'), getPaintings(1, GALLERY_PAGE_SIZE)]);
    return pageMetadata({
        path: '/',
        title: homeTitle(seo?.title),
        description: homeDescription(seo?.description),
        image: data[0]?.imageUrl,
        imageAlt: data[0] ? data[0].seoAltText || paintingDisplayTitle(data[0]) : undefined,
    });
}

export default async function Home() {
    const [{ data, hasMore }, seo, total, colourOptions, formats, appearance] = await Promise.all([
        getPaintings(1, GALLERY_PAGE_SIZE),
        getPageSeo('home'),
        getPaintingCount().catch(() => null),
        getColourOptions(),
        getFormatOptions(),
        getAppearance(),
    ]);
    const colours = appearance.colourFilter ? colourOptions : [];
    const heading = seo?.h1 && seo.h1 !== 'Opere Uniche, Dipinti di Gianmi' ? seo.h1 : 'I dipinti di Gianmi';
    const introduction = seo?.subtitle && !seo.subtitle.startsWith('Percorsi pittorici istintivi ed ermetici:')
        ? seo.subtitle
        : 'Galleria Gianmi è la galleria d’arte online di Gianmario Ferrari, pittore di Borghetto Lodigiano.';
    const initialPaintings = await withPalettes(data);
    // The title borrows the colours of the first painting on the wall.
    const titleColours = initialPaintings[0]?.palette ?? [];
    const titleFill = appearance.paintedTitle && titleColours.length >= 2
        ? `linear-gradient(100deg, ${titleColours.map((colour, index, all) => `${colour} ${index / all.length * 100}% ${(index + 1) / all.length * 100}%`).join(', ')})`
        : null;
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': absoluteUrl('/#website'),
        name: SITE_NAME,
        alternateName: new URL(absoluteUrl('/')).hostname,
        description: homeDescription(seo?.description),
        url: absoluteUrl('/'),
        inLanguage: 'it',
        creator: { '@type': 'Person', '@id': absoluteUrl('/biografia#artista'), name: ARTIST_NAME, alternateName: 'Gianmi' },
    };

    return (
        <div className="gallery-page min-h-screen">
            <JsonLd data={jsonLd} />
            <section id="opere" aria-labelledby="gallery-title" className={`gallery-shell gallery-exhibition${appearance.wall ? ' gallery-wall' : ''}`}>
                {appearance.wall && <WallLight />}
                <header className={`gallery-intro gallery-index-heading${appearance.heroShapes ? '' : ' gallery-index-heading--plain'}`}>
                    {appearance.heroShapes && <HeroContours />}
                    <h1 id="gallery-title" className={titleFill ? 'title-paint' : undefined}
                        style={titleFill ? { '--title-fill': titleFill } as React.CSSProperties : undefined}>{heading}</h1>
                    <InkRule variant={1} className="ink-rule--heading ink-rule--center" />
                    <p>{introduction}</p>
                    {appearance.promise && (
                        <p className="gallery-promise">
                            Opere originali, trattativa diretta con l’artista
                            <Link href="/acquista-quadri" className="gallery-text-link">Come acquistare <ArrowUpRight aria-hidden="true" size={15} /></Link>
                        </p>
                    )}
                </header>
                {data.length > 0 && (
                    <>
                        <Gallery initialPaintings={initialPaintings} initialHasMore={hasMore} total={total} colours={colours} formats={formats} />
                        <Link className="gallery-text-link mt-3" href="/opere" prefetch={false}>
                            Indice dei dipinti per titolo <ArrowUpRight aria-hidden="true" size={17} />
                        </Link>
                    </>
                )}
            </section>

            {appearance.quotes && <div className="gallery-shell"><ArtQuote name="cezanne" /></div>}

            <section id="lodigiano" aria-labelledby="lodigiano-title" className="gallery-shell gallery-local">
                <h2 id="lodigiano-title" className="gallery-section-title">Una galleria d’arte nel Lodigiano</h2>
                <div>
                    <p>Galleria Gianmi raccoglie i dipinti di Gianmario Ferrari, nato a Borghetto Lodigiano. Nel 2014 l’artista ha presentato al Cesaris di Casalpusterlengo la mostra <Link href="/stile/oltre-il-muro-della-cronaca" className="gallery-accent underline underline-offset-4">Oltre il muro</Link>, a cura di Amedeo Anelli.</p>
                    <p className="mt-3">Il catalogo riunisce composizioni geometriche, dipinti astratti e opere figurative della ricerca ermetica di Gianmi. Dalla scheda di un quadro puoi chiedere all’artista prezzo, disponibilità e modalità di consegna.</p>
                    <div className="gallery-local-links">
                        <Link href="/biografia" className="gallery-text-link">Il percorso dell’artista <ArrowUpRight aria-hidden="true" size={17} /></Link>
                        <Link href="/stile#rassegna-stampa" className="gallery-text-link">Mostre e rassegna stampa <ArrowUpRight aria-hidden="true" size={17} /></Link>
                        <Link href="/acquista-quadri" className="gallery-text-link">Acquistare i dipinti di Gianmi <ArrowUpRight aria-hidden="true" size={17} /></Link>
                    </div>
                </div>
            </section>
        </div>
    );
}
