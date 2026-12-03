'use client';

import { X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useEffectEvent, useRef } from 'react';
import type { ReactNode } from 'react';
import { openOrigin } from '@/lib/open-origin';

interface ModalProps {
    children: ReactNode;
    label?: string;
    labelledBy?: string;
    kind?: 'artwork' | 'reading';
    onDismiss?: () => void;
}

export default function Modal({ children, label, labelledBy, kind = 'reading', onDismiss }: ModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const bodyRef = useRef<HTMLDivElement>(null);
    const router = useRouter();
    const pathname = usePathname();

    // A new artwork in the same dialog starts from the top.
    useEffect(() => {
        bodyRef.current?.scrollTo({ top: 0 });
    }, [pathname]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        dialog.showModal();

        // Artworks open from an oval that grows out of the point the visitor touched.
        // Only when opened from the gallery: moving between artworks inside the dialog does not replay it.
        const recent = performance.now() - openOrigin.at < 2000;
        if (kind === 'artwork' && recent && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
            openOrigin.at = 0;
            const rect = dialog.getBoundingClientRect();
            dialog.style.setProperty('--ox', `${openOrigin.x - rect.left}px`);
            dialog.style.setProperty('--oy', `${openOrigin.y - rect.top}px`);
            dialog.dataset.opening = '';
            dialog.addEventListener('animationend', () => delete dialog.dataset.opening, { once: true });
        }
        return () => {
            if (dialog.open) dialog.close();
            document.body.style.overflow = previousOverflow;
        };
    }, [kind]);

    function dismiss() {
        dialogRef.current?.close();
        if (onDismiss) onDismiss();
        else router.back();
    }
    const onPulledAway = useEffectEvent(() => dismiss());

    // Phones: pulling an artwork down from the top of the dialog closes it, like a photo in an app.
    useEffect(() => {
        const dialog = dialogRef.current, body = bodyRef.current;
        if (kind !== 'artwork' || !dialog || !body || !matchMedia('(max-width: 51.99rem) and (pointer: coarse)').matches) return;
        let start: { x: number; y: number; at: number } | null = null;
        let pulling = false, offset = 0;
        const reset = (animate: boolean) => {
            dialog.style.transition = animate ? 'translate .25s cubic-bezier(.16, 1, .3, 1)' : '';
            dialog.style.translate = '';
            dialog.style.removeProperty('--pull');
            delete dialog.dataset.pulling;
        };
        function onStart(event: TouchEvent) {
            const target = event.target as Element;
            // Gestures with their own meaning: the 3D room, the wall preview, a zoomed photo, full screen, form fields.
            if (event.touches.length !== 1 || body!.scrollTop > 0 || target.closest('canvas, input, textarea, select, .artwork-photo-viewport[data-zoomed], [data-fullscreen], .wall-try, .artwork-related-list')) {
                start = null;
                return;
            }
            start = { x: event.touches[0].clientX, y: event.touches[0].clientY, at: Date.now() };
            pulling = false;
        }
        function onMove(event: TouchEvent) {
            if (!start) return;
            const dx = event.touches[0].clientX - start.x, dy = event.touches[0].clientY - start.y;
            if (!pulling) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
                // Only a clear downward pull from the top; anything else is a scroll or a swipe.
                if (dy <= 0 || Math.abs(dx) > dy * .7 || body!.scrollTop > 0) { start = null; return; }
                pulling = true;
                dialog!.dataset.pulling = '';
                dialog!.style.transition = 'none';
            }
            event.preventDefault();
            offset = Math.max(0, dy);
            dialog!.style.translate = `0 ${offset}px`;
            dialog!.style.setProperty('--pull', String(Math.min(1, offset / 300)));
        }
        function onEnd() {
            if (!start || !pulling) { start = null; return; }
            const speed = offset / Math.max(1, Date.now() - start.at);
            start = null;
            pulling = false;
            if (offset > 120 || (offset > 50 && speed > .6)) {
                dialog!.style.transition = 'translate .2s ease-in';
                dialog!.style.translate = '0 100%';
                setTimeout(() => { reset(false); onPulledAway(); }, 180);
            } else reset(true);
        }
        dialog.addEventListener('touchstart', onStart, { passive: true });
        dialog.addEventListener('touchmove', onMove, { passive: false });
        dialog.addEventListener('touchend', onEnd);
        dialog.addEventListener('touchcancel', onEnd);
        return () => {
            dialog.removeEventListener('touchstart', onStart);
            dialog.removeEventListener('touchmove', onMove);
            dialog.removeEventListener('touchend', onEnd);
            dialog.removeEventListener('touchcancel', onEnd);
            reset(false);
        };
    }, [kind]);


    return (
        <dialog
            ref={dialogRef}
            className={`gallery-dialog gallery-dialog--${kind}`}
            aria-label={labelledBy ? undefined : label}
            aria-labelledby={labelledBy}
            onCancel={event => {
                event.preventDefault();
                // Esc first leaves a photo shown full screen, then closes the dialog.
                if (dialogRef.current?.querySelector('[data-fullscreen]')) return;
                dismiss();
            }}
            onClick={event => {
                if (event.target !== event.currentTarget) return;
                const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
                if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
                    dismiss();
                }
            }}
        >
            <div className="gallery-dialog-toolbar">
                {kind === 'artwork' && <span className="gallery-dialog-grabber" aria-hidden="true" />}
                <button type="button" className="gallery-icon-button" aria-label="Chiudi" onClick={dismiss}>
                    <X aria-hidden="true" size={22} />
                </button>
            </div>
            <div className="gallery-dialog-body" ref={bodyRef}>{children}</div>
        </dialog>
    );
}
