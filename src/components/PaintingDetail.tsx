import Image, { getImageProps } from 'next/image';
import Link from 'next/link';
import { ArrowDownLeft, ArrowUpRight, CalendarDays, Mail, Maximize } from 'lucide-react';
import type { getPainting } from '@/app/actions';
import { absoluteUrl, paintingDescription } from '@/lib/seo';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { artworkInquiryEmail, artworkInquiryMessage, artworkInquiryWhatsApp, artworkMeasurements, artworkStatus, artworkStatusLabels, formatArtworkMeasurements } from '@/lib/painting-commerce';
import { paintingInquiryPath, paintingPath } from '@/lib/public-paths';
import { artworkImageSizes } from '@/lib/gallery-page';
import { getStudioContact, studioVisitHref } from '@/lib/studio-contact';
import ArtworkInquiryBar from './ArtworkInquiryBar';
import ArtworkStage from './ArtworkStage';
import CopyArtworkLink from './CopyArtworkLink';

interface PaintingDetailProps {
    painting: NonNullable<Awaited<ReturnType<typeof getPainting>>>;
    isModal?: boolean;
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
    const message = artworkInquiryMessage(title, url, formattedDimensions, status === 'commission');
    const whatsapp = contact?.whatsapp ? artworkInquiryWhatsApp(contact.whatsapp, message) : null;
    const email = contact?.email ? artworkInquiryEmail(contact.email, title, message) : null;
    const action = status === 'commission' ? 'Richiedi una commissione' : 'Richiedi informazioni sull’opera';
    const channel = whatsapp ? 'WhatsApp' : email ? 'email' : undefined;
    const inquiryHref = whatsapp || email || paintingInquiryPath(painting);
    const actionsId = `artwork-actions-${painting.id}`;
    const specs = ([
        ['Anno', painting.year],
        ['Tecnica', painting.medium],
        ['Supporto', painting.support],
        ['Dimensioni', formattedDimensions],
    ] as const).filter(([, value]) => value);
    const imageAlt = painting.seoAltText || title;
    const { props: texture } = getImageProps({ src: painting.imageUrl, alt: imageAlt, width: 960, height: 960 });

    return (
        <div className={`artwork-view ${isModal ? 'artwork-view--modal' : 'gallery-page artwork-view--page'}`}>
            <ArtworkStage key={painting.id} textureUrl={texture.src} dimensions={dimensions} title={title} paintingId={painting.id}>
                <Image
                    src={painting.imageUrl}
                    overrideSrc={painting.imageUrl}
                    alt={imageAlt}
                    fill
                    sizes={artworkImageSizes}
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
                <p className="artwork-status" data-status={status}>{artworkStatusLabels[status]}</p>
                {specs.length > 0 && (
                    <dl className="artwork-specs">
                        {specs.map(([label, value]) => (
                            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                        ))}
                    </dl>
                )}

                {contact && (
                    <div className="artwork-actions" id={actionsId}>
                        <a href={inquiryHref} className="gallery-primary-link artwork-inquiry-primary"
                            target={whatsapp ? '_blank' : undefined} rel={whatsapp ? 'noopener noreferrer' : undefined}
                            aria-label={channel ? `${action} via ${channel}` : undefined}
                            data-umami-event="richiesta-opera" data-umami-event-opera={painting.id} data-umami-event-canale={channel?.toLowerCase()}>
                            {action} <ArrowUpRight aria-hidden="true" size={18} />
                        </a>
                        <p className="artwork-inquiry-note">Trattativa diretta con l’artista: prezzo e disponibilità su richiesta.</p>
                        <div className="artwork-secondary-actions">
                            <a href={studioVisitHref(contact, { title, url, dimensions: formattedDimensions })} className="gallery-text-link"
                                target={contact.whatsapp ? '_blank' : undefined} rel={contact.whatsapp ? 'noopener noreferrer' : undefined}
                                data-umami-event="visita-studio" data-umami-event-opera={painting.id}>
                                <CalendarDays aria-hidden="true" size={16} /> Prenota una visita in studio
                            </a>
                            {whatsapp && email && (
                                <a href={email} className="gallery-text-link" data-umami-event="richiesta-opera" data-umami-event-opera={painting.id} data-umami-event-canale="email">
                                    <Mail aria-hidden="true" size={16} /> Scrivi via email
                                </a>
                            )}
                        </div>
                    </div>
                )}
                {description && <p className="artwork-description">{description}</p>}
                <div className="artwork-original">
                    <CopyArtworkLink url={url} />
                    <a href={painting.imageUrl} target="_blank" rel="noopener noreferrer" className="gallery-text-link">
                        <Maximize aria-hidden="true" size={16} /> Apri immagine originale
                    </a>
                </div>
            </div>
            {contact && (
                <ArtworkInquiryBar actionsId={actionsId} href={inquiryHref} label={status === 'commission' ? 'Richiedi una commissione' : 'Richiedi informazioni'}
                    title={title} external={Boolean(whatsapp)} channel={channel?.toLowerCase()} paintingId={painting.id} />
            )}
        </div>
    );
}
