'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import InkLoader from './InkLoader';
import { flickHeading } from '@/lib/flick-heading';

type Opening = { href: string; src: string; title: string; from: DOMRect; ratio: number; placeholder: string };

// Opening an artwork waits for its page. Meanwhile the touched picture lifts to the middle of the screen,
// and if the wait goes on the ink cylinder draws itself under it. The dialog then takes its place.
// Inside an open dialog (related works), the dialog itself shows a progress line instead.
export default function ArtworkOpening() {
    const pathname = usePathname();
    const [opening, setOpening] = useState<Opening | null>(null);
    const [leaving, setLeaving] = useState(false);
    const picture = useRef<HTMLImageElement>(null);

    // The artwork is on screen (its dialog, or its page): the overlay fades out under it.
    useEffect(() => {
        if (!opening || leaving) return;
        const arrived = () => location.pathname === opening.href && !!document.querySelector('dialog[open] .artwork-view, .artwork-view--page');
        const check = () => { if (arrived()) setLeaving(true); };
        const observer = new MutationObserver(check);
        observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
        const frame = requestAnimationFrame(check);
        return () => { observer.disconnect(); cancelAnimationFrame(frame); };
    }, [opening, leaving]);

    useEffect(() => {
        function onClick(event: MouseEvent) {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="/opera/"]');
            if (!link || link.target || link.hasAttribute('download') || link.closest('.artwork-pager, .admin-shell')) return;
            const href = new URL(link.href).pathname;
            flickHeading.current = null;
            if (href === location.pathname || /\/(scheda\.pdf|anteprima\.jpg)$/.test(href)) return;
            const dialog = document.querySelector<HTMLDialogElement>('dialog[open]');
            if (dialog) {
                dialog.dataset.navigating = '';
                return;
            }
            const image = link.querySelector('img');
            const src = image?.currentSrc || image?.src;
            if (!image || !src) return;
            const from = image.getBoundingClientRect();
            setLeaving(false);
            setOpening({
                // Until the gallery photo has loaded, its blurred placeholder stands in.
                placeholder: getComputedStyle(image).backgroundImage,
                href, src, title: link.querySelector('h2, h3')?.textContent || image.alt,
                from, ratio: image.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : from.width / from.height || 1,
            });
        }
        // Capture: Next.js links stop the click from reaching listeners further up.
        document.addEventListener('click', onClick, true);
        return () => document.removeEventListener('click', onClick, true);
    }, []);

    // The dialog moved to another work: its progress line goes away.
    useEffect(() => {
        for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog[data-navigating]')) delete dialog.dataset.navigating;
    }, [pathname]);

    // The picture flies from its place in the gallery to the middle of the screen.
    useEffect(() => {
        const element = picture.current;
        if (!opening || !element || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
        const to = element.getBoundingClientRect();
        const { from } = opening;
        const dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2);
        element.animate([
            { transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width})` },
            { transform: 'none' },
        ], { duration: 420, easing: 'cubic-bezier(.2, .7, .2, 1)' });
    }, [opening]);

    // Never stuck: the overlay leaves after a while, on Back, or when it has faded.
    useEffect(() => {
        if (!opening) return;
        const timer = setTimeout(() => setLeaving(true), leaving ? 260 : 15000);
        const back = () => setLeaving(true);
        window.addEventListener('popstate', back);
        return () => { clearTimeout(timer); window.removeEventListener('popstate', back); };
    }, [opening, leaving]);

    useEffect(() => {
        if (!leaving) return;
        const timer = setTimeout(() => { setOpening(null); setLeaving(false); }, 250);
        return () => clearTimeout(timer);
    }, [leaving]);

    if (!opening) return null;
    return (
        <div className="artwork-opening" data-leaving={leaving || undefined} style={{ '--opening-ratio': opening.ratio } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={picture} src={opening.src} alt="" style={{ backgroundImage: opening.placeholder !== 'none' ? opening.placeholder : undefined }} />
            <InkLoader label={`Apro «${opening.title}»…`} />
        </div>
    );
}
