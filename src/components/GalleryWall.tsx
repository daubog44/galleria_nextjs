'use client';

import { getImageProps } from 'next/image';
import { useRouter } from 'next/navigation';
import { useLayoutEffect, useRef, type ComponentProps, type RefObject } from 'react';
import { artworkImageSizes } from '@/lib/gallery-page';
import { paintingPath } from '@/lib/public-paths';
import PaintingCard from './PaintingCard';
import { recordOpenOrigin } from '@/lib/open-origin';

type Painting = ComponentProps<typeof PaintingCard>['painting'];

export default function GalleryWall({ paintings, eager = false, ref }: {
    paintings: Painting[];
    eager?: boolean;
    ref?: RefObject<HTMLUListElement | null>;
}) {
    const internalRef = useRef<HTMLUListElement>(null);
    const wallRef = ref ?? internalRef;
    const router = useRouter();
    const warmed = useRef(new Set<number>());

    // Fetch the artwork page and its large photo as soon as the visitor shows intent, so the dialog opens at once.
    function warm(painting: Painting) {
        if (warmed.current.has(painting.id)) return;
        warmed.current.add(painting.id);
        router.prefetch(paintingPath(painting));
        const { props } = getImageProps({ src: painting.imageUrl, alt: '', fill: true, sizes: artworkImageSizes });
        const image = new window.Image();
        image.sizes = artworkImageSizes;
        if (props.srcSet) image.srcset = props.srcSet;
        image.src = props.src;
    }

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
        <ul ref={wallRef} id="gallery-works" className="gallery-hang" role="list"
            onPointerDown={event => recordOpenOrigin(event.clientX, event.clientY)}>
            {paintings.map((painting, index) => (
                <li key={painting.id} onPointerEnter={() => warm(painting)} onPointerDown={() => warm(painting)} onFocus={() => warm(painting)}>
                    <PaintingCard painting={painting} eager={eager && index === 0} />
                </li>
            ))}
        </ul>
    );
}
