'use client';

import { ArrowUpRight, CalendarDays, Mail } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { artworkInquiryEmail, artworkInquiryMessage, artworkInquiryWhatsApp, inquiryQuestions, type InquiryQuestion } from '@/lib/painting-commerce';
import ArtworkInquiryBar from './ArtworkInquiryBar';
import { ListToggle } from './ArtworkList';

// The inquiry the visitor sends: the selected questions travel with the message on every channel.
export default function ArtworkInquiry({ actionsId, paintingId, title, url, image, dimensions, commission, whatsappBase, email, fallbackHref, studioHref, studioExternal }: {
    actionsId: string;
    paintingId: number;
    title: string;
    url: string;
    image?: string;
    dimensions?: string;
    commission: boolean;
    whatsappBase?: string;
    email?: string;
    fallbackHref: string;
    studioHref: string;
    studioExternal: boolean;
}) {
    const [questions, setQuestions] = useState<InquiryQuestion[]>([]);
    const options = (Object.keys(inquiryQuestions) as InquiryQuestion[]).filter(key => key !== 'misure' || !dimensions);
    const message = artworkInquiryMessage(title, url, dimensions, commission, questions);
    const whatsapp = whatsappBase ? artworkInquiryWhatsApp(whatsappBase, message) : null;
    const mail = email ? artworkInquiryEmail(email, title, message) : null;
    const href = whatsapp || mail || fallbackHref;
    const channel = whatsapp ? 'whatsapp' : mail ? 'email' : undefined;
    const label = commission ? 'Richiedi una commissione' : 'Chiedi a Gianmi se è disponibile';
    const labels: Record<InquiryQuestion, string> = { misure: 'Misure', cornice: 'Cornice', spedizione: 'Spedizione', certificato: 'Certificato' };

    function toggle(key: InquiryQuestion) {
        setQuestions(current => current.includes(key) ? current.filter(item => item !== key) : options.filter(item => item === key || current.includes(item)));
    }

    return (
        <div className="artwork-actions" id={actionsId}>
            <fieldset className="inquiry-questions">
                <legend>Chiedi anche</legend>
                <div>
                    {options.map(key => (
                        <label key={key}>
                            <input type="checkbox" checked={questions.includes(key)} onChange={() => toggle(key)} />
                            <span>{labels[key]}</span>
                        </label>
                    ))}
                </div>
            </fieldset>
            <a href={href} className="gallery-primary-link artwork-inquiry-primary"
                target={whatsapp ? '_blank' : undefined} rel={whatsapp ? 'noopener noreferrer' : undefined}
                aria-label={channel ? `${label} via ${channel === 'whatsapp' ? 'WhatsApp' : 'email'}` : undefined}
                data-umami-event="richiesta-opera" data-umami-event-opera={paintingId} data-umami-event-canale={channel}
                data-umami-event-domande={questions.join(',') || undefined}>
                {label} <ArrowUpRight aria-hidden="true" size={18} />
            </a>
            <div className="artwork-secondary-actions">
                <a href={studioHref} className="gallery-text-link"
                    target={studioExternal ? '_blank' : undefined} rel={studioExternal ? 'noopener noreferrer' : undefined}
                    data-umami-event="visita-studio" data-umami-event-opera={paintingId}>
                    <CalendarDays aria-hidden="true" size={16} /> Prenota una visita in studio
                </a>
                {whatsapp && mail && (
                    <a href={mail} className="gallery-text-link" data-umami-event="richiesta-opera" data-umami-event-opera={paintingId} data-umami-event-canale="email">
                        <Mail aria-hidden="true" size={16} /> Scrivi via email
                    </a>
                )}
                <ListToggle artwork={{ id: paintingId, title, url, image }} />
            </div>
            <p className="artwork-privacy-note">Il tuo messaggio serve solo a risponderti. <Link href="/privacy">Privacy</Link></p>
            <ArtworkInquiryBar actionsId={actionsId} href={href} label={commission ? 'Richiedi una commissione' : 'Chiedi a Gianmi'}
                title={title} external={Boolean(whatsapp)} channel={channel} paintingId={paintingId} />
        </div>
    );
}
