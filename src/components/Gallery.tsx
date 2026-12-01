'use client';

import { getImageProps } from 'next/image';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import GalleryWall from './GalleryWall';
import { galleryImageQuality, galleryImageSizes, type GalleryPage, type GalleryPainting } from '@/lib/gallery-page';

interface GalleryProps {
    initialPaintings: GalleryPainting[];
    initialHasMore: boolean;
}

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

export default function Gallery({ initialPaintings, initialHasMore }: GalleryProps) {
    const [paintings, setPaintings] = useState<GalleryPainting[]>(initialPaintings);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(initialHasMore);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const wall = useRef<HTMLUListElement>(null);
    const [announcement, setAnnouncement] = useState('');
    const loadMore = useRef<HTMLButtonElement>(null);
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

    const loadMorePaintings = async (event: MouseEvent<HTMLButtonElement>) => {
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
            if (fromKeyboard && newItems.length && (!button.isConnected || document.activeElement === button)) {
                wall.current?.children.item(paintings.length)?.querySelector('a')?.focus({ preventScroll: true });
            }
            setAnnouncement(newItems.length ? `${newItems.length} nuove opere caricate.` : 'Tutte le opere sono già visibili.');
        } catch {
            setLoadError(true);
        } finally {
            if (previousAnchor !== undefined) pageStyle.overflowAnchor = previousAnchor;
            loading.current = false;
            setIsLoading(false);
        }
    };

    return (
        <>
            <GalleryWall paintings={paintings} eager deferThumbnails ref={wall} />

            {initialHasMore && (
                <div className="gallery-actions">
                    <span className="sr-only" role="status">{loadError ? '' : announcement}</span>
                    {loadError && <p role="status">Caricamento interrotto.</p>}
                    <div>
                        {hasMore && (
                            <button ref={loadMore} className="gallery-primary-link" type="button" aria-controls="gallery-works"
                                onClick={loadMorePaintings} aria-disabled={isLoading}>
                                {isLoading ? 'Caricamento…' : loadError ? 'Riprova' : 'Carica altre opere'}
                            </button>
                        )}
                        <Link className="gallery-text-link" href="/opere/2">Sfoglia per pagine</Link>
                    </div>
                </div>
            )}
        </>
    );
}
