import Image from 'next/image';
import Link from 'next/link';
import { ArrowDownLeft, ArrowUpRight, Maximize } from 'lucide-react';
import type { getPainting } from '@/app/actions';
import { paintingDescription } from '@/lib/seo';
import { paintingDisplayTitle } from '@/lib/painting-title';

interface PaintingDetailProps {
    painting: NonNullable<Awaited<ReturnType<typeof getPainting>>>;
    isModal?: boolean;
}

const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });

export default function PaintingDetail({ painting, isModal = false }: PaintingDetailProps) {
    const title = paintingDisplayTitle(painting);
    const description = paintingDescription(painting);
    const price = painting.price !== null && Number.isFinite(painting.price) && painting.price >= 0
        ? euro.format(painting.price) : null;
    const Heading = isModal ? 'h2' : 'h1';

    return (
        <div className={`artwork-view ${isModal ? 'artwork-view--modal' : 'gallery-page artwork-view--page'}`}>
            <div className="artwork-stage">
                <Image
                    src={painting.imageUrl}
                    alt={painting.seoAltText || title}
                    fill
                    sizes="(max-width: 767px) 100vw, (max-width: 1440px) 72vw, 1040px"
                    className="artwork-image"
                    priority
                />
            </div>
            <div className="artwork-details">
                {!isModal && (
                    <Link href="/#opere" className="gallery-back-link">
                        <ArrowDownLeft aria-hidden="true" size={16} /> Tutte le opere
                    </Link>
                )}
                <Heading className="artwork-title">{title}</Heading>
                {description && <p className="artwork-description">{description}</p>}
                {painting.width && painting.height && (
                    <p className="artwork-dimensions">{painting.width} × {painting.height} cm</p>
                )}

                <div className="artwork-actions">
                    {painting.sold ? (
                        <p className="artwork-price">Opera venduta</p>
                    ) : (
                        <>
                            <p className="artwork-price">{price ?? 'Prezzo su richiesta'}</p>
                            {painting.externalLink ? (
                                <a href={painting.externalLink} target="_blank" rel="noopener noreferrer" className="gallery-primary-link">
                                    Acquista <ArrowUpRight aria-hidden="true" size={18} />
                                </a>
                            ) : (
                                <Link href="/contatti" className="gallery-primary-link">
                                    Chiedi informazioni <ArrowUpRight aria-hidden="true" size={18} />
                                </Link>
                            )}
                        </>
                    )}
                    <a href={painting.imageUrl} target="_blank" rel="noopener noreferrer" className="gallery-text-link">
                        <Maximize aria-hidden="true" size={16} /> Apri immagine originale
                    </a>
                </div>
            </div>
        </div>
    );
}
