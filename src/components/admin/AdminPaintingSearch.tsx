'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';

// The same search as the gallery's home page, for the back office lists: it filters after a short pause.
export default function AdminPaintingSearch({ found }: { found?: number }) {
    const router = useRouter();
    const pathname = usePathname();
    const params = useSearchParams();
    const current = params.get('cerca') ?? '';
    const [query, setQuery] = useState(current);
    const [pending, startTransition] = useTransition();
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    // Back and forward buttons change the address: the field follows it.
    useEffect(() => { setQuery(current); }, [current]);
    useEffect(() => () => clearTimeout(timer.current), []);

    function go(text: string) {
        const next = new URLSearchParams(params.toString());
        next.delete('page');
        if (text.trim().length >= 2) next.set('cerca', text.trim().slice(0, 80));
        else next.delete('cerca');
        if ((next.get('cerca') ?? '') === current) return;
        startTransition(() => router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false }));
    }

    function onChange(text: string) {
        setQuery(text);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => go(text), 300);
    }

    return (
        <form role="search" className="admin-search" onSubmit={event => { event.preventDefault(); clearTimeout(timer.current); go(query); }}>
            <label htmlFor="admin-painting-search">Cerca tra i quadri</label>
            <div className="admin-search-field">
                <Search aria-hidden="true" size={18} />
                <input id="admin-painting-search" type="search" value={query} onChange={event => onChange(event.currentTarget.value)}
                    placeholder="cilindri, blu, figura, 2019, numero…" autoComplete="off" enterKeyHint="search" maxLength={80}
                    aria-busy={pending || undefined} aria-describedby={current ? 'admin-search-count' : undefined} />
                {query && (
                    <button type="button" aria-label="Cancella la ricerca" onClick={() => { setQuery(''); clearTimeout(timer.current); go(''); }}>
                        <X aria-hidden="true" size={16} />
                    </button>
                )}
            </div>
            {current && found !== undefined && (
                <p id="admin-search-count" role="status">
                    {found === 0 ? `Nessun quadro trovato per «${current}».` : `${found} ${found === 1 ? 'quadro trovato' : 'quadri trovati'} per «${current}».`}
                </p>
            )}
        </form>
    );
}
