'use client';

import { getImageProps } from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import GalleryWall from './GalleryWall';
import { galleryImageSizes, type GalleryPage, type GalleryPainting } from '@/lib/gallery-page';

interface GalleryProps {
    initialPaintings: GalleryPainting[];
    initialHasMore: boolean;
}

function warmGalleryImages(paintings: GalleryPainting[]) {
    const count = window.matchMedia('(min-width: 64rem)').matches ? 3 : 2;
    for (const painting of paintings.slice(0, count)) {
        const { props } = getImageProps({ src: painting.imageUrl, alt: '', fill: true, sizes: galleryImageSizes });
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
    const firstNewArtwork = useRef<number | null>(null);
    const loadMore = useRef<HTMLButtonElement>(null);
    const loading = useRef(false);
    const preparedPage = useRef<{ page: number; result: Promise<GalleryPage | null> } | null>(null);

    useEffect(() => {
        const index = firstNewArtwork.current;
        if (index === null || paintings.length <= index) return;
        firstNewArtwork.current = null;
        if (document.activeElement === loadMore.current || document.activeElement === document.body) {
            wall.current?.children.item(index)?.querySelector('a')?.focus();
        }
    }, [paintings.length]);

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

    const loadMorePaintings = async () => {
        if (loading.current) return;
        loading.current = true;
        setIsLoading(true);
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
            if (newItems.length) firstNewArtwork.current = paintings.length;
            for (let offset = 0; offset < newItems.length; offset += 3) {
                if (offset > 0) await nextPaint();
                const batch = newItems.slice(offset, offset + 3);
                setPaintings(previous => [...previous, ...batch]);
            }
            setPage(nextPage);
            setHasMore(next.hasMore);
        } catch {
            setLoadError(true);
        } finally {
            loading.current = false;
            setIsLoading(false);
        }
    };

    return (
        <>
            <GalleryWall paintings={paintings} eager ref={wall} />

            {initialHasMore && (
                <div className="gallery-actions">
                    <span className="sr-only" role="status">{isLoading ? 'Caricamento delle opere…' : ''}</span>
                    {loadError && <p role="status">Caricamento interrotto.</p>}
                    <div>
                        {hasMore && (
                            <button ref={loadMore} className="gallery-primary-link" type="button" aria-controls="gallery-works"
                                onClick={loadMorePaintings} disabled={isLoading}>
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
