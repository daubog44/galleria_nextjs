import Image, { getImageProps } from 'next/image';
import Link from 'next/link';
import { ArrowDownLeft, FileText, Maximize } from 'lucide-react';
import type { getPainting } from '@/app/actions';
import { absoluteUrl, paintingDescription } from '@/lib/seo';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { artworkMeasurements, artworkStatus, artworkStatusLabels, formatArtworkMeasurements, publicPrice } from '@/lib/painting-commerce';
import { paintingInquiryPath, paintingPath } from '@/lib/public-paths';
import { artworkImageSizes, galleryImageQuality, galleryImageSizes } from '@/lib/gallery-page';
import { getStudioContact, studioVisitHref } from '@/lib/studio-contact';
import ArtworkInquiry from './ArtworkInquiry';
import ArtworkStage from './ArtworkStage';
import { getArtworkNeighbours } from '@/app/actions';
import { getArtworkImageSizes } from '@/lib/painting-images';
import { getArtworkPalette, type ArtworkPalette } from '@/lib/artwork-palette';
import { siteFileKey } from '@/lib/site-files';
import CopyArtworkLink from './CopyArtworkLink';

interface PaintingDetailProps {
    painting: NonNullable<Awaited<ReturnType<typeof getPainting>>>;
    isModal?: boolean;
}

// The colours of the room around the photo, as CSS variables.
function stageTint(palette: ArtworkPalette): Record<string, string> {
    return {
        '--art-ground': palette.ground,
        '--art-1': palette.colors[0],
        '--art-2': palette.colors[1] ?? palette.colors[0],
        ...(palette.blur ? { '--art-blur': `url("${palette.blur}")` } : {}),
    };
}

export default async function PaintingDetail({ painting, isModal = false }: PaintingDetailProps) {
    const title = paintingDisplayTitle(painting);
    const description = paintingDescription(painting);
    const Heading = isModal ? 'h2' : 'h1';
    const dimensions = artworkMeasurements(painting.width, painting.height);
    const formattedDimensions = dimensions ? formatArtworkMeasurements(dimensions) : undefined;
    const status = artworkStatus(painting);
    const canInquire = status !== 'private_collection' && status !== 'sold';
    const contact = canInquire ? await getStudioContact() : null;
    const url = absoluteUrl(paintingPath(painting));
    const actionsId = `artwork-actions-${painting.id}`;
    const specs = ([
        ['Anno', painting.year],
        ['Tecnica', painting.medium],
        ['Supporto', painting.support],
        ['Dimensioni', formattedDimensions],
    ] as const).filter(([, value]) => value);
    const imageAlt = painting.seoAltText || title;
    const { props: texture } = getImageProps({ src: painting.imageUrl, alt: imageAlt, width: 960, height: 960 });
    const [sizes, palette, neighbours] = await Promise.all([
        getArtworkImageSizes([painting.imageUrl]), getArtworkPalette(painting.imageUrl), getArtworkNeighbours(painting.id),
    ]);
    // Each neighbour carries the srcset of its photo, so the stage can load it before the visitor moves on,
    // and a tiny blurred version shown at once while it loads.
    const windowWorks = neighbours ? [...neighbours.ahead, ...neighbours.behind] : [];
    const palettes = new Map(await Promise.all(windowWorks.map(async work =>
        [work.id, await getArtworkPalette(work.imageUrl).catch(() => null)] as const)));
    // Each work in the window also carries its colours, so the room around the photo changes with it.
    const neighbourLink = (work: { id: number; slug: string | null; title: string | null; seoTitle: string | null; imageUrl: string } | null, own?: ArtworkPalette | null) => {
        if (!work) return null;
        const { props } = getImageProps({ src: work.imageUrl, alt: '', fill: true, sizes: artworkImageSizes });
        const workPalette = own === undefined ? palettes.get(work.id) : own;
        const blur = workPalette?.blur;
        return {
            href: paintingPath(work), title: paintingDisplayTitle(work),
            image: { src: props.src, srcSet: props.srcSet, sizes: artworkImageSizes, ...(blur ? { blur } : {}) },
            ...(workPalette ? { tint: stageTint(workPalette) } : {}),
        };
    };
    const navigation = neighbours ? {
        prev: neighbourLink(neighbours.prev), next: neighbourLink(neighbours.next),
        // Nearest first: next, previous, then further ahead and behind.
        preload: [neighbours.ahead[0], neighbours.behind[0], neighbours.ahead[1], neighbours.ahead[2], neighbours.behind[1]]
            .filter(work => work !== undefined).map(work => neighbourLink(work)),
        // The works a quick flick can reach before the next page arrives, nearest first.
        ahead: neighbours.ahead.map(work => neighbourLink(work)), behind: neighbours.behind.map(work => neighbourLink(work)),
        // This work too: a flick that ends here keeps its preloaded photo on screen until the page's own is ready.
        current: neighbourLink(painting, palette)!,
        position: neighbours.position, total: neighbours.total, replace: isModal,
    } : undefined;
    const photoSize = sizes.get(siteFileKey(painting.imageUrl) || '');
    // Each artwork's own colours tint its room, its colour band and its accents.
    const paletteStyle = palette ? {
        '--art-ground': palette.ground,
        '--art-band': `linear-gradient(90deg, ${palette.colors.map((color, index, all) => `${color} ${index / all.length * 100}% ${(index + 1) / all.length * 100}%`).join(', ')})`,
        ...Object.fromEntries(palette.colors.map((color, index) => [`--art-${index + 1}`, color])),
        ...(palette.blur ? { '--art-blur': `url("${palette.blur}")` } : {}),
    } as React.CSSProperties : undefined;
    const ratio = photoSize ? photoSize.width / photoSize.height : undefined;

    return (
        <div className={`artwork-view ${isModal ? 'artwork-view--modal' : 'gallery-page artwork-view--page'}`} style={paletteStyle} data-palette={palette ? '' : undefined}>
            <ArtworkStage key={painting.id} textureUrl={texture.src} dimensions={dimensions} title={title} paintingId={painting.id} ratio={ratio} navigation={navigation}>
                {/* In the dialog, the gallery thumbnail is already cached: show it at once, the full photo replaces it when ready. */}
                {isModal && <Image src={painting.imageUrl} alt="" aria-hidden="true" fill sizes={galleryImageSizes} quality={galleryImageQuality}
                    className="artwork-image artwork-image--preview" />}
                <Image
                    src={painting.imageUrl}
                    overrideSrc={painting.imageUrl}
                    alt={imageAlt}
                    fill
                    sizes={artworkImageSizes}
                    className="artwork-image"
                    priority
                    {...(palette?.blur && !isModal ? { placeholder: 'blur' as const, blurDataURL: palette.blur } : {})}
                />
            </ArtworkStage>
            <div className="artwork-details">
                {!isModal && (
                    <Link href="/#opere" className="gallery-back-link">
                        <ArrowDownLeft aria-hidden="true" size={16} /> Tutte le opere
                    </Link>
                )}
                <Heading className="artwork-title" id={isModal ? 'artwork-dialog-title' : undefined}>{title}</Heading>
                {palette && <span className="artwork-band" aria-hidden="true" />}
                <div className="artwork-status-row">
                    <p className="artwork-status" data-status={status}>{artworkStatusLabels[status]}</p>
                    {canInquire && <p className="artwork-price" data-mode={publicPrice(painting).mode}>{publicPrice(painting).label}</p>}
                </div>
                {specs.length > 0 && (
                    <dl className="artwork-specs">
                        {specs.map(([label, value]) => (
                            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                        ))}
                    </dl>
                )}

                {!canInquire && (
                    <p className="artwork-unavailable">
                        {status === 'sold' ? 'Quest’opera è stata venduta.' : 'Quest’opera fa parte di una collezione privata e non è in vendita.'}{' '}
                        <Link href="/acquista-quadri" className="gallery-text-link">Guarda le opere disponibili</Link>
                    </p>
                )}
                {contact && (
                    <>
                        <div className="artwork-artist">
                            <Image src="/sitedata/autore_foto.jpg" alt="Gianmario Ferrari, in arte Gianmi, al cavalletto" width={112} height={112} sizes="56px" />
                            <p><strong>Scrivi direttamente a Gianmi.</strong> Risponde l’artista, dal suo studio a Borghetto Lodigiano.</p>
                        </div>
                        <ArtworkInquiry actionsId={actionsId} paintingId={painting.id} title={title} url={url} image={painting.imageUrl} dimensions={formattedDimensions}
                            commission={status === 'commission'} whatsappBase={contact.whatsapp} email={contact.email}
                            fallbackHref={paintingInquiryPath(painting)} studioHref={studioVisitHref(contact, { title, url, dimensions: formattedDimensions })}
                            studioExternal={Boolean(contact.whatsapp)} />
                    </>
                )}
                {description && <p className="artwork-description">{description}</p>}
                <div className="artwork-original">
                    <a href={`${paintingPath(painting)}/scheda.pdf`} target="_blank" rel="noopener" className="gallery-text-link artwork-sheet-link"
                        data-umami-event="scheda-pdf" data-umami-event-opera={painting.id}>
                        <FileText aria-hidden="true" size={16} /> Scheda PDF per architetti e designer
                    </a>
                    <CopyArtworkLink url={url} />
                    <a href={painting.imageUrl} target="_blank" rel="noopener noreferrer" className="gallery-icon-button"
                        aria-label="Apri immagine originale" title="Apri immagine originale">
                        <Maximize aria-hidden="true" size={18} />
                    </a>
                </div>
            </div>
        </div>
    );
}
