'use client';

import { Check, Link2 } from 'lucide-react';
import { useState } from 'react';

export default function CopyArtworkLink({ url }: { url: string }) {
    const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');

    async function copy() {
        try {
            await navigator.clipboard.writeText(url);
            setStatus('copied');
        } catch {
            setStatus('error');
        }
    }

    return (
        <span>
            <button type="button" className="gallery-icon-button" aria-label={status === 'copied' ? 'Link copiato' : 'Copia link dell’opera'}
                title={status === 'copied' ? 'Link copiato' : 'Copia link dell’opera'} onClick={copy}>
                {status === 'copied' ? <Check aria-hidden="true" size={18} /> : <Link2 aria-hidden="true" size={18} />}
            </button>
            <span className="sr-only" role="status">{status === 'copied' ? 'Link copiato.' : ''}</span>
            {status === 'error' && <input className="artwork-copy-fallback" aria-label="Link dell’opera"
                readOnly value={url} onFocus={event => event.currentTarget.select()} />}
        </span>
    );
}
