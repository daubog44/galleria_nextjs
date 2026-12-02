'use client';

import { useEffect, useRef } from 'react';

// Desktop only: a soft gallery light that follows the visitor across the wall of paintings.
export default function WallLight() {
    const marker = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const wall = marker.current?.parentElement;
        if (!wall || !matchMedia('(min-width: 64rem) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
        let frame = 0;
        let point = { x: 0, y: 0 };
        const paint = () => {
            frame = 0;
            const rect = wall.getBoundingClientRect();
            wall.style.setProperty('--lx', `${point.x - rect.left}px`);
            wall.style.setProperty('--ly', `${point.y - rect.top}px`);
            wall.dataset.lit = '';
        };
        const move = (event: PointerEvent) => {
            point = { x: event.clientX, y: event.clientY };
            if (!frame) frame = requestAnimationFrame(paint);
        };
        const leave = () => delete wall.dataset.lit;
        wall.addEventListener('pointermove', move, { passive: true });
        wall.addEventListener('pointerleave', leave);
        return () => {
            wall.removeEventListener('pointermove', move);
            wall.removeEventListener('pointerleave', leave);
            cancelAnimationFrame(frame);
        };
    }, []);

    return <span ref={marker} hidden />;
}
