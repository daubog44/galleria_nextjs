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
    const [batches, setBatches] = useState<Painting[][]>([initialPaintings]);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(initialHasMore);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const newestBatch = useRef<HTMLUListElement>(null);
    const loadMore = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (batches.length === 1) return;
        if (document.activeElement === loadMore.current || document.activeElement === document.body) {
            newestBatch.current?.querySelector('a')?.focus();
        }
    }, [batches.length]);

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

            setBatches((previous) => {
                const seen = new Set(previous.flat().map(painting => painting.id));
                const newItems = data.filter(painting => !seen.has(painting.id));
                return newItems.length ? [...previous, newItems] : previous;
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
            {batches.map((paintings, index) => (
                <GalleryWall
                    key={paintings[0].id}
                    paintings={paintings}
                    eager={index === 0}
                    ref={index === batches.length - 1 ? newestBatch : undefined}
                />
            ))}

            {initialHasMore && (
                <div className="gallery-actions">
                    {(isLoading || loadError) && (
                        <p role="status">{isLoading ? 'Caricamento delle opere…' : 'Caricamento interrotto.'}</p>
                    )}
                    <div>
                        {hasMore && (
                            <button ref={loadMore} className="gallery-primary-link" type="button" onClick={loadMorePaintings} disabled={isLoading}>
                                {loadError ? 'Riprova' : 'Carica altre opere'}
                            </button>
                        )}
                        <Link className="gallery-text-link" href="/opere/2">Sfoglia per pagine</Link>
                    </div>
                </div>
            )}
        </>
    );
}
