'use client';

import { useEffect, useLayoutEffect, useRef, type ComponentProps, type RefObject } from 'react';
import PaintingCard from './PaintingCard';

type Painting = ComponentProps<typeof PaintingCard>['painting'];

export default function GalleryWall({ paintings, eager = false, deferThumbnails = false, ref }: {
    paintings: Painting[];
    eager?: boolean;
    deferThumbnails?: boolean;
    ref?: RefObject<HTMLUListElement | null>;
}) {
    const internalRef = useRef<HTMLUListElement>(null);
    const wallRef = ref ?? internalRef;

    useEffect(() => {
        if (!deferThumbnails) return;
        const pending = wallRef.current?.querySelectorAll<HTMLImageElement>('img[data-gallery-src]:not([srcset])');
        if (!pending?.length) return;
        function load(image: HTMLImageElement) {
            if (image.dataset.gallerySrcset) image.srcset = image.dataset.gallerySrcset;
            if (image.dataset.gallerySrc) image.src = image.dataset.gallerySrc;
        }
        if (typeof IntersectionObserver === 'undefined') {
            pending.forEach(load);
            return;
        }
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                observer.unobserve(entry.target);
                load(entry.target as HTMLImageElement);
            }
        }, { rootMargin: '480px 0px' });
        pending.forEach(image => observer.observe(image));
        return () => observer.disconnect();
    }, [deferThumbnails, paintings.length, wallRef]);

    useLayoutEffect(() => {
        const wall = wallRef.current;
        if (!wall || typeof ResizeObserver === 'undefined') return;
        const works = Array.from(wall.children) as HTMLLIElement[];

        const layout = () => {
            const style = getComputedStyle(wall);
            const columns = Number(style.getPropertyValue('--gallery-columns'));
            if (columns < 2) {
                delete wall.dataset.masonry;
                return;
            }

            const gap = parseFloat(style.columnGap);
            const rowGap = parseFloat(style.rowGap);
            const width = (wall.getBoundingClientRect().width - gap * (columns - 1)) / columns;
            wall.style.setProperty('--gallery-work-width', `${width}px`);
            wall.dataset.masonry = 'true';

            const heights = works.map(work => work.getBoundingClientRect().height);
            const ends = Array<number>(columns).fill(0);
            works.forEach((work, index) => {
                const top = Math.min(...ends);
                const column = ends.indexOf(top);
                work.style.setProperty('--gallery-work-left', `${column * (width + gap)}px`);
                work.style.setProperty('--gallery-work-top', `${top}px`);
                ends[column] += heights[index] + rowGap;
            });
            wall.style.setProperty('--gallery-wall-height', `${Math.max(0, Math.max(...ends) - rowGap)}px`);
        };

        layout();
        let frame = 0;
        const observer = new ResizeObserver(() => {
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                layout();
            });
        });
        observer.observe(wall);
        for (const work of works) observer.observe(work);
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
        };
    }, [paintings.length, wallRef]);

    return (
        <>
            {deferThumbnails && <noscript><style>{'.gallery-deferred-image { display: none; }'}</style></noscript>}
            <ul ref={wallRef} id="gallery-works" className="gallery-hang" role="list">
                {paintings.map((painting, index) => (
                    <li key={painting.id}>
                        <PaintingCard painting={painting} eager={eager && index === 0} deferThumbnail={deferThumbnails && index >= 3} />
                    </li>
                ))}
            </ul>
        </>
    );
}
