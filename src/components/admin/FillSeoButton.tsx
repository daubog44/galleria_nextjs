'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { fillArtworkSeo, finishArtworkSeoFill, listArtworksMissingSeo } from '@/app/admin/paintings/actions';

// One artwork per request, with progress, so a long run never hits the server's time limit.
export default function FillSeoButton({ missing }: { missing: number }) {
    const router = useRouter();
    const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
    const stop = useRef(false);
    if (!missing && !progress) return null;

    async function run() {
        stop.current = false;
        const ids = await listArtworksMissingSeo();
        setProgress({ done: 0, total: ids.length });
        let fields = 0, ai = 0, fallback = 0, errors = 0;
        for (const [index, id] of ids.entries()) {
            if (stop.current) break;
            const result = await fillArtworkSeo(id).catch(() => ({ ok: false, filled: [], source: null }));
            if (!result.ok) errors++;
            fields += result.filled.length;
            if (result.source === 'ai') ai++;
            if (result.source === 'testo') fallback++;
            setProgress({ done: index + 1, total: ids.length });
        }
        await finishArtworkSeoFill();
        setProgress(null);
        toast.success(`Campi SEO compilati: ${fields}. Con l’AI: ${ai} opere${fallback ? `, con testo neutro: ${fallback}` : ''}${errors ? `, errori: ${errors}` : ''}.`);
        router.refresh();
    }

    return progress ? (
        <div className="seo-fill">
            <progress value={progress.done} max={progress.total || 1} aria-label="Avanzamento" />
            <span>{progress.done} di {progress.total} opere</span>
            <button type="button" className="catalogue-action" onClick={() => { stop.current = true; }}>Interrompi</button>
        </div>
    ) : (
        <button type="button" className="catalogue-action" onClick={() => void run()}>
            Compila tutti i dati SEO mancanti ({missing} opere)
        </button>
    );
}
