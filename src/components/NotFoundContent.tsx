'use client';

import Link from 'next/link';
import { ArrowLeft, Home } from 'lucide-react';

export default function NotFoundContent() {
    return (
        <div className="gallery-page grid min-h-[65svh] place-items-center px-4 py-12">
            <div className="gallery-intro w-full max-w-xl">
                <h1>Pagina non trovata</h1>
                <p>Sembra che l&apos;opera che stai cercando sia stata spostata o non sia mai esistita.</p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    <Link href="/" className="gallery-primary-link">
                        <Home aria-hidden="true" size={16} /> Torna alla galleria
                    </Link>
                    <button type="button" onClick={() => window.history.back()} className="gallery-text-link">
                        <ArrowLeft aria-hidden="true" size={16} /> Indietro
                    </button>
                </div>
            </div>
        </div>
    );
}
