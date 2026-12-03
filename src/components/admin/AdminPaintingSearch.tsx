'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';

// The same search as the gallery's home page, for the back office lists: it filters after a short pause.
type FilterOption = { key: string; label: string; count: number };

export default function AdminPaintingSearch({ found, filters = [], filter }: { found?: number; filters?: FilterOption[]; filter?: string }) {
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

    function navigate(next: URLSearchParams) {
        next.delete('page');
        startTransition(() => router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false }));
    }

    function go(text: string) {
        const next = new URLSearchParams(params.toString());
        if (text.trim().length >= 2) next.set('cerca', text.trim().slice(0, 80));
        else next.delete('cerca');
        if ((next.get('cerca') ?? '') === current) return;
        navigate(next);
    }

    function pick(key: string | null) {
        const next = new URLSearchParams(params.toString());
        if (key) next.set('filtro', key);
        else next.delete('filtro');
        navigate(next);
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
                    aria-busy={pending || undefined} aria-describedby={current || filter ? 'admin-search-count' : undefined} />
                {query && (
                    <button type="button" aria-label="Cancella la ricerca" onClick={() => { setQuery(''); clearTimeout(timer.current); go(''); }}>
                        <X aria-hidden="true" size={16} />
                    </button>
                )}
            </div>
            {filters.length > 0 && (
                <div className="admin-filters" role="group" aria-label="Filtra i quadri">
                    <button type="button" aria-pressed={!filter} onClick={() => pick(null)}>Tutti</button>
                    {filters.map(option => (
                        <button key={option.key} type="button" aria-pressed={filter === option.key} onClick={() => pick(filter === option.key ? null : option.key)}>
                            {option.label} <small>{option.count}</small>
                        </button>
                    ))}
                </div>
            )}
            {(current || filter) && found !== undefined && (
                <p id="admin-search-count" role="status">
                    {found === 0 ? 'Nessun quadro trovato' : `${found} ${found === 1 ? 'quadro trovato' : 'quadri trovati'}`}
                    {current ? ` per «${current}»` : ''}
                    {filter ? ` tra «${filters.find(option => option.key === filter)?.label ?? filter}»` : ''}.
                </p>
            )}
        </form>
    );
}
