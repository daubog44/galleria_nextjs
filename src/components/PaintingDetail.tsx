import Image, { getImageProps } from 'next/image';
import Link from 'next/link';
import { ArrowDownLeft, ArrowUpRight, Maximize } from 'lucide-react';
import type { getPainting } from '@/app/actions';
import { paintingDescription } from '@/lib/seo';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { formatPaintingPrice, publicPaintingPrice } from '@/lib/painting-commerce';
import { paintingInquiryPath } from '@/lib/public-paths';
import ArtworkStage from './ArtworkStage';

interface PaintingDetailProps {
    painting: NonNullable<Awaited<ReturnType<typeof getPainting>>>;
    isModal?: boolean;
}

export default function PaintingDetail({ painting, isModal = false }: PaintingDetailProps) {
    const title = paintingDisplayTitle(painting);
    const description = paintingDescription(painting);
    const price = publicPaintingPrice(painting.price);
    const Heading = isModal ? 'h2' : 'h1';
    const dimensions = painting.width && painting.height
        && Number.isFinite(painting.width) && Number.isFinite(painting.height)
        && painting.width > 0 && painting.height > 0
        ? { width: painting.width, height: painting.height }
        : null;
    const imageAlt = painting.seoAltText || title;
    const { props: texture } = getImageProps({ src: painting.imageUrl, alt: imageAlt, width: 960, height: 960 });

    return (
        <div className={`artwork-view ${isModal ? 'artwork-view--modal' : 'gallery-page artwork-view--page'}`}>
            <ArtworkStage textureUrl={texture.src} dimensions={dimensions} title={title} paintingId={painting.id}>
                <Image
                    src={painting.imageUrl}
                    alt={imageAlt}
                    fill
                    sizes="(max-width: 767px) 100vw, (max-width: 1440px) 72vw, 1040px"
                    className="artwork-image"
                    priority
                />
            </ArtworkStage>
            <div className="artwork-details">
                {!isModal && (
                    <Link href="/#opere" className="gallery-back-link">
                        <ArrowDownLeft aria-hidden="true" size={16} /> Tutte le opere
                    </Link>
                )}
                <Heading className="artwork-title">{title}</Heading>
                {dimensions && (
                    <p className="artwork-dimensions">{dimensions.width} × {dimensions.height} cm</p>
                )}

                <div className="artwork-actions">
                    {painting.sold ? (
                        <p className="artwork-price">Opera venduta</p>
                    ) : (
                        <>
                            <p className="artwork-price">{price === null ? 'Prezzo su richiesta' : formatPaintingPrice(price)}</p>
                            {painting.externalLink ? (
                                <a href={painting.externalLink} target="_blank" rel="noopener noreferrer" className="gallery-primary-link" data-umami-event="acquisto-opera" data-umami-event-opera={painting.id}>
                                    Acquista <ArrowUpRight aria-hidden="true" size={18} />
                                </a>
                            ) : (
                                <Link href={paintingInquiryPath(painting)} className="gallery-primary-link" data-umami-event="richiesta-opera" data-umami-event-opera={painting.id}>
                                    Chiedi disponibilità <ArrowUpRight aria-hidden="true" size={18} />
                                </Link>
                            )}
                        </>
                    )}
                    <a href={painting.imageUrl} target="_blank" rel="noopener noreferrer" className="gallery-text-link">
                        <Maximize aria-hidden="true" size={16} /> Apri immagine originale
                    </a>
                </div>
                {description && <p className="artwork-description">{description}</p>}
            </div>
        </div>
    );
}
