'use client';

import { getImageProps } from 'next/image';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { ArrowDown, LayoutGrid, Search, Square, X } from 'lucide-react';
import GalleryWall from './GalleryWall';
import { galleryImageQuality, galleryImageSizes, type GalleryPage, type GalleryPainting } from '@/lib/gallery-page';
import { GALLERY_PAGE_SIZE } from '@/lib/public-paths';
import type { ColourOption } from './ColourChips';
import type { FormatOption } from '@/lib/artwork-formats';

interface GalleryProps {
    initialPaintings: GalleryPainting[];
    initialHasMore: boolean;
    total: number | null;
    colours?: ColourOption[];
    formats?: FormatOption[];
}

type FilterKind = 'colore' | 'formato' | 'cerca';
// Words that always find works in this catalogue: shapes, themes and colours.
const searchSuggestions = ['cilindri', 'vetrata', 'figura', 'coni', 'sfere', 'blu', 'rosso'];
type Filter = { kind: FilterKind; value: string };

function warmGalleryImages(paintings: GalleryPainting[]) {
    const count = window.matchMedia('(min-width: 64rem)').matches ? 3 : 2;
    for (const painting of paintings.slice(0, count)) {
        const { props } = getImageProps({ src: painting.imageUrl, alt: '', fill: true, sizes: galleryImageSizes, quality: galleryImageQuality });
        const thumbnail = new window.Image();
        thumbnail.fetchPriority = 'low';
        thumbnail.sizes = galleryImageSizes;
        if (props.srcSet) thumbnail.srcset = props.srcSet;
        thumbnail.src = props.src;
    }
}

function nextPaint() {
    return new Promise<void>(resolve => {
        requestAnimationFrame(() => { requestAnimationFrame(() => resolve()); });
    });
}

export default function Gallery({ initialPaintings, initialHasMore, total, colours = [], formats = [] }: GalleryProps) {
    // Colour and format filters: one at a time, applied in place, so the chips and the page stay where they are.
    const [filter, setFilter] = useState<Filter | null>(null);
    const colour = filter?.kind === 'colore' ? filter.value : null;
    const format = filter?.kind === 'formato' ? filter.value : null;
    const searched = filter?.kind === 'cerca' ? filter.value : null;
    const [query, setQuery] = useState('');
    const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const [filtered, setFiltered] = useState<GalleryPainting[] | null>(null);
    const [filtering, setFiltering] = useState(false);
    const filterRequest = useRef(0);

    const filterAbort = useRef<AbortController | null>(null);
    const [filterError, setFilterError] = useState<Filter | null>(null);

    const applyFilter = useCallback(async (next: Filter | null) => {
        // Every call supersedes the previous one: abort it and always settle the loading state.
        filterAbort.current?.abort();
        const controller = new AbortController();
        filterAbort.current = controller;
        const request = ++filterRequest.current;
        setFilter(next);
        setFilterError(null);
        const url = new URL(window.location.href);
        url.searchParams.delete('colore');
        url.searchParams.delete('formato');
        url.searchParams.delete('cerca');
        if (next) url.searchParams.set(next.kind, next.value);
        window.history.replaceState(window.history.state, '', url);
        if (!next) {
            setFiltering(false);
            setFiltered(null);
            return;
        }
        setFiltering(true);
        const timeout = setTimeout(() => controller.abort(), 10_000);
        const page = await fetch(next.kind === 'cerca' ? `/api/opere/cerca?q=${encodeURIComponent(next.value)}` : `/api/opere/${next.kind}/${next.value}`, { signal: controller.signal })
            .then(response => response.ok ? response.json() as Promise<GalleryPage> : null)
            .catch(() => null)
            .finally(() => clearTimeout(timeout));
        if (request !== filterRequest.current) return;
        setFiltering(false);
        if (page) setFiltered(page.data);
        else setFilterError(next);
    }, []);

    useEffect(() => {
        const search = new URLSearchParams(window.location.search);
        const initialColour = search.get('colore'), initialFormat = search.get('formato'), initialSearch = search.get('cerca')?.trim();
        if (initialSearch) {
            setQuery(initialSearch);
            void applyFilter({ kind: 'cerca', value: initialSearch.slice(0, 80) });
        } else if (initialColour && colours.some(option => option.family === initialColour)) void applyFilter({ kind: 'colore', value: initialColour });
        else if (initialFormat && formats.some(option => option.format === initialFormat)) void applyFilter({ kind: 'formato', value: initialFormat });
    }, [applyFilter, colours, formats]);

    // Typing searches after a short pause; a chip or "Tutti" clears the text.
    function onSearch(value: string) {
        setQuery(value);
        clearTimeout(searchTimer.current);
        const text = value.trim();
        searchTimer.current = setTimeout(() => {
            if (text.length >= 2) void applyFilter({ kind: 'cerca', value: text.slice(0, 80) });
            else if (filter?.kind === 'cerca') void applyFilter(null);
        }, text ? 350 : 0);
    }

    // A suggested word fills the field and searches at once.
    function suggest(word: string) {
        clearTimeout(searchTimer.current);
        setQuery(word);
        void applyFilter({ kind: 'cerca', value: word });
    }

    function choose(next: Filter | null) {
        clearTimeout(searchTimer.current);
        setQuery('');
        void applyFilter(next);
    }

    // Phones: two works per row instead of one, remembered on this device.
    const [compact, setCompact] = useState(false);
    useEffect(() => {
        try {
            if (localStorage.getItem('gallery-compact') === '1') setCompact(true);
        } catch { /* storage unavailable: start with the large view */ }
    }, []);
    function toggleCompact(next: boolean) {
        setCompact(next);
        try { localStorage.setItem('gallery-compact', next ? '1' : '0'); } catch { /* not remembered */ }
    }

    const [paintings, setPaintings] = useState<GalleryPainting[]>(initialPaintings);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(initialHasMore);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const wall = useRef<HTMLUListElement>(null);
    const [announcement, setAnnouncement] = useState('');
    const loadMore = useRef<HTMLAnchorElement>(null);
    const loading = useRef(false);
    const preparedPage = useRef<{ page: number; result: Promise<GalleryPage | null> } | null>(null);

    const preparePage = useCallback((nextPage: number, warmImages: boolean) => {
        if (preparedPage.current?.page === nextPage) return preparedPage.current.result;

        const result = fetch(`/api/opere/${nextPage}`)
            .then(response => response.ok ? response.json() as Promise<GalleryPage> : null)
            .catch(() => null);
        const request = { page: nextPage, result };
        preparedPage.current = request;

        void result.then(next => {
            if (preparedPage.current !== request) return;
            if (!next) preparedPage.current = null;
            else if (warmImages) warmGalleryImages(next.data);
        }).catch(() => undefined);
        return result;
    }, []);

    useEffect(() => {
        const button = loadMore.current;
        const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
        if (!button || !hasMore || loadError || isLoading || connection?.saveData || typeof IntersectionObserver === 'undefined') return;

        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();
            void preparePage(page + 1, true);
        }, { rootMargin: '800px 0px' });
        observer.observe(button);
        return () => observer.disconnect();
    }, [hasMore, isLoading, loadError, page, preparePage]);

    const loadMorePaintings = async (event: MouseEvent<HTMLAnchorElement>) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (loading.current) return;
        const fromKeyboard = event.detail === 0;
        const button = event.currentTarget;
        const pageStyle = document.body.style;
        let previousAnchor: string | undefined;
        loading.current = true;
        setIsLoading(true);
        setAnnouncement('Caricamento delle opere…');
        setLoadError(false);
        try {
            const nextPage = page + 1;
            const next = await preparePage(nextPage, false);
            preparedPage.current = null;
            if (!next) {
                setLoadError(true);
                return;
            }

            const existing = new Set(paintings.map(painting => painting.id));
            const newItems = next.data.filter(painting => !existing.has(painting.id));
            const moveFocus = fromKeyboard && document.activeElement === button;
            // The controls and footer move down during each batch. Keep the viewport on the existing works.
            if (!fromKeyboard && document.activeElement === button) button.blur();
            previousAnchor = pageStyle.overflowAnchor;
            pageStyle.overflowAnchor = 'none';
            for (let offset = 0; offset < newItems.length; offset += 3) {
                if (offset > 0) await nextPaint();
                const batch = newItems.slice(offset, offset + 3);
                setPaintings(previous => [...previous, ...batch]);
            }
            setPage(nextPage);
            setHasMore(next.hasMore);
            await nextPaint();
            if (moveFocus && newItems.length && (document.activeElement === button || (!button.isConnected && document.activeElement === document.body))) {
                wall.current?.children.item(paintings.length)?.querySelector('a')?.focus({ preventScroll: true });
            }
            setAnnouncement(newItems.length ? `${newItems.length} opere aggiunte alla galleria.` : 'Tutte le opere sono già visibili.');
        } catch {
            setLoadError(true);
        } finally {
            if (previousAnchor !== undefined) pageStyle.overflowAnchor = previousAnchor;
            loading.current = false;
            setIsLoading(false);
        }
    };

    const visible = paintings.length;
    // If the catalogue changed while browsing, trust the page endpoint's hasMore.
    const remaining = total !== null && total > visible ? Math.min(GALLERY_PAGE_SIZE, total - visible) : null;
    const displayTotal = !hasMore ? visible : total !== null && total > visible ? total : null;
    const moreLabel = remaining === 1 ? 'Mostra 1 altra opera'
        : remaining ? `Mostra altre ${remaining} opere` : 'Mostra altre opere';

    return (
        <>
            <form role="search" className="gallery-search" onSubmit={event => { event.preventDefault(); onSearch(query); }}>
                <label htmlFor="gallery-search-input" className="colour-chips-label">Cerca tra le opere</label>
                <div className="gallery-search-field">
                    <Search aria-hidden="true" size={18} />
                    <input id="gallery-search-input" type="search" value={query} onChange={event => onSearch(event.currentTarget.value)}
                        placeholder="cilindri, blu, figura, vetrata…" autoComplete="off" enterKeyHint="search" maxLength={80}
                        aria-busy={(filtering && !!searched) || undefined} data-umami-event="cerca-opere" />
                    {query && (
                        <button type="button" aria-label="Cancella la ricerca" onClick={() => choose(null)}><X aria-hidden="true" size={16} /></button>
                    )}
                </div>
                <div className="gallery-density" role="group" aria-label="Dimensione delle opere">
                    <button type="button" aria-pressed={!compact} onClick={() => toggleCompact(false)} aria-label="Una opera per riga" title="Una opera per riga">
                        <Square aria-hidden="true" size={18} />
                    </button>
                    <button type="button" aria-pressed={compact} onClick={() => toggleCompact(true)} aria-label="Due opere per riga" title="Due opere per riga"
                        data-umami-event="vista-compatta">
                        <LayoutGrid aria-hidden="true" size={18} />
                    </button>
                </div>
            </form>
            {colours.length > 0 && (
                <div className="colour-chips" role="group" aria-label="Filtra per colore">
                    <span className="colour-chips-label">Cerca per colore</span>
                    <ul role="list">
                        <li>
                            <button type="button" aria-pressed={!filter} onClick={() => choose(null)}>Tutti</button>
                        </li>
                        {colours.map(option => (
                            <li key={option.family}>
                                <button type="button" aria-pressed={colour === option.family} aria-busy={(filtering && colour === option.family) || undefined}
                                    onClick={() => choose(colour === option.family ? null : { kind: 'colore', value: option.family })}
                                    style={{ '--chip': option.swatch } as React.CSSProperties} data-umami-event="filtro-colore" data-umami-event-colore={option.family}>
                                    <span aria-hidden="true" />{option.name}<small>{option.count}</small>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            {formats.length > 0 && (
                <div className="colour-chips format-chips" role="group" aria-label="Filtra per formato">
                    <span className="colour-chips-label">Formato</span>
                    <ul role="list">
                        {formats.map(option => (
                            <li key={option.format}>
                                <button type="button" aria-pressed={format === option.format} aria-busy={(filtering && format === option.format) || undefined}
                                    onClick={() => choose(format === option.format ? null : { kind: 'formato', value: option.format })}
                                    style={{ '--shape': option.ratio } as React.CSSProperties} data-umami-event="filtro-formato" data-umami-event-formato={option.format}>
                                    <span aria-hidden="true" />{option.name}<small>{option.count}</small>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* The result count sits right under the filters, where the eye is after typing or tapping a chip. */}
            <p className="gallery-result-count" role="status" data-visible={(filtered !== null && !filtering) || undefined}>
                {filtered && !filtering && (filtered.length === 0 ? 'Nessuna opera trovata.' : <>
                    <span><strong>{filtered.length}</strong> {filtered.length === 1 ? 'opera' : 'opere'}
                        {searched ? ` per «${searched}»` : colour ? ` con toni ${colours.find(option => option.family === colour)?.name.toLowerCase()}`
                            : ` in formato ${formats.find(option => option.format === format)?.name.toLowerCase()}`}</span>
                    <button type="button" className="gallery-text-link" onClick={() => choose(null)}>Mostra tutte</button>
                </>)}
            </p>
            {filterError && (
                <p className="gallery-browse-error colour-filter-error" role="alert">
                    Non riesco a caricare queste opere.{' '}
                    <button type="button" className="gallery-text-link" onClick={() => void applyFilter(filterError)}>Riprova</button>
                </p>
            )}
            <div className="gallery-results" data-busy={filtering || undefined} data-compact={compact || undefined}>
                {filtered && filtered.length === 0
                    ? (
                        <div className="gallery-search-empty">
                            <p>Nessuna opera per «{filter?.value}». Prova con una forma, un tema o un colore:</p>
                            <ul role="list">
                                {searchSuggestions.map(word => (
                                    <li key={word}><button type="button" onClick={() => suggest(word)} data-umami-event="cerca-suggerimento">{word}</button></li>
                                ))}
                            </ul>
                            <button type="button" className="gallery-text-link" onClick={() => choose(null)}>Mostra tutte le opere</button>
                        </div>
                    )
                    : filtered
                    ? <GalleryWall key={`${filter?.kind}-${filter?.value}`} paintings={filtered} />
                    : <GalleryWall paintings={paintings} eager ref={wall} />}
            </div>

            {filtered ? (
                <div className="gallery-continuation">
                    <p className="gallery-browse-progress"><span><strong>{filtered.length}</strong> {colour
                        ? `opere con toni ${colours.find(option => option.family === colour)?.name.toLowerCase()}`
                        : searched ? `${filtered.length === 1 ? 'opera trovata' : 'opere trovate'} per «${searched}»`
                        : `opere in formato ${formats.find(option => option.format === format)?.name.toLowerCase()}`}</span></p>
                    <div className="gallery-browse-action">
                        <button type="button" className="gallery-primary-link" onClick={() => choose(null)}>Mostra tutte le opere</button>
                    </div>
                </div>
            ) : (
                <div className="gallery-continuation">
                    <div className="gallery-browse-progress">
                        <p><strong>{visible}</strong>{displayTotal === null ? ' opere mostrate' : ` di ${displayTotal} opere`}</p>
                        {displayTotal !== null && <progress aria-hidden="true" value={visible} max={displayTotal} />}
                    </div>
                    {hasMore && (
                        <div className="gallery-browse-action">
                            <Link ref={loadMore} className="gallery-primary-link" href={`/opere/${page + 1}`} prefetch={false}
                                aria-controls="gallery-works" onClick={loadMorePaintings} aria-disabled={isLoading || undefined}>
                                <span>{isLoading ? 'Caricamento…' : loadError ? 'Riprova' : moreLabel}</span>
                                <ArrowDown aria-hidden="true" size={18} />
                            </Link>
                        </div>
                    )}
                    <p className={loadError ? 'gallery-browse-error' : 'sr-only'} role="status">
                        {loadError ? 'Impossibile caricare altre opere.' : announcement}
                    </p>
                </div>
            )}
        </>
    );
}
