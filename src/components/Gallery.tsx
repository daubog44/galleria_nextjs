'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import GalleryWall from './GalleryWall';
import { getPaintings } from '@/app/actions';
type Painting = Awaited<ReturnType<typeof getPaintings>>['data'][number];

interface GalleryProps {
    initialPaintings: Painting[];
    initialHasMore: boolean;
    pageSize: number;
}

export default function Gallery({ initialPaintings, initialHasMore, pageSize }: GalleryProps) {
    const [paintings, setPaintings] = useState<Painting[]>(initialPaintings);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(initialHasMore);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const wall = useRef<HTMLUListElement>(null);
    const previousCount = useRef(initialPaintings.length);
    const loadMore = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const firstNew = previousCount.current;
        previousCount.current = paintings.length;
        if (paintings.length > firstNew && (document.activeElement === loadMore.current || document.activeElement === document.body)) {
            wall.current?.children.item(firstNew)?.querySelector('a')?.focus();
        }
    }, [paintings.length]);

    const loadMorePaintings = async () => {
        if (isLoading) return;
        setIsLoading(true);
        setLoadError(false);
        try {
            const nextPage = page + 1;
            const { data, hasMore: moreAvailable, error } = await getPaintings(nextPage, pageSize);
            if (error) {
                setLoadError(true);
                return;
            }

            setPaintings((previous) => {
                const seen = new Set(previous.map(painting => painting.id));
                const newItems = data.filter(painting => !seen.has(painting.id));
                return newItems.length ? [...previous, ...newItems] : previous;
            });
            setPage(nextPage);
            setHasMore(moreAvailable);
        } catch {
            setLoadError(true);
        } finally {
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
