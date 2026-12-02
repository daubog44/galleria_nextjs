'use client';

import { ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';

// Keeps the inquiry reachable on phones once the main inquiry button scrolls out of view.
export default function ArtworkInquiryBar({ actionsId, href, label, title, external, channel, paintingId }: {
    actionsId: string;
    href: string;
    label: string;
    title: string;
    external: boolean;
    channel?: string;
    paintingId: number;
}) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const actions = document.getElementById(actionsId);
        if (!actions || typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver(([entry]) => setVisible(!entry.isIntersecting));
        observer.observe(actions);
        return () => observer.disconnect();
    }, [actionsId]);

    return (
        <div className="artwork-inquiry-bar" data-visible={visible} aria-hidden={!visible || undefined} inert={!visible || undefined}>
            <p>{title}</p>
            <a href={href} className="gallery-primary-link" target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}
                data-umami-event="richiesta-opera" data-umami-event-opera={paintingId} data-umami-event-canale={channel}
                data-umami-event-posizione="barra">
                {label} <ArrowUpRight aria-hidden="true" size={17} />
            </a>
        </div>
    );
}
