'use client';

import { useState } from 'react';
import PaintingCard from './PaintingCard';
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

            setPaintings((prev) => {
                // Strict filtering: Only add items that don't already exist in the state
                const newItems = data.filter(newItem => !prev.some(existingItem => existingItem.id === newItem.id));
                return [...prev, ...newItems];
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
            <div className="gallery-hang">
                {paintings.map(painting => (
                    <PaintingCard key={painting.id} painting={painting} />
                ))}
            </div>

            {hasMore && (
                <div className="flex flex-col items-center gap-3 pt-10">
                    {isLoading && <p role="status">Caricamento delle opere…</p>}
                    {loadError && <p role="status">Caricamento interrotto.</p>}
                    <button className="gallery-primary-link" type="button" onClick={loadMorePaintings} disabled={isLoading}>
                        {loadError ? 'Riprova' : 'Carica altre opere'}
                    </button>
                </div>
            )}
        </>
    );
}
