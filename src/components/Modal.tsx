'use client';

import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { openOrigin } from '@/lib/open-origin';

interface ModalProps {
    children: ReactNode;
    label: string;
    kind?: 'artwork' | 'reading';
    onDismiss?: () => void;
}

export default function Modal({ children, label, kind = 'reading', onDismiss }: ModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const router = useRouter();

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        dialog.showModal();

        // Artworks open from an oval that grows out of the point the visitor touched.
        if (kind === 'artwork' && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
            const rect = dialog.getBoundingClientRect();
            const recent = performance.now() - openOrigin.at < 2000;
            dialog.style.setProperty('--ox', `${(recent ? openOrigin.x : innerWidth / 2) - rect.left}px`);
            dialog.style.setProperty('--oy', `${(recent ? openOrigin.y : innerHeight / 2) - rect.top}px`);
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

    return (
        <dialog
            ref={dialogRef}
            className={`gallery-dialog gallery-dialog--${kind}`}
            aria-label={label}
            onCancel={event => {
                event.preventDefault();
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
                <button type="button" className="gallery-icon-button" aria-label="Chiudi" onClick={dismiss}>
                    <X aria-hidden="true" size={22} />
                </button>
            </div>
            <div className="gallery-dialog-body">{children}</div>
        </dialog>
    );
}
