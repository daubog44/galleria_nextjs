'use client';

import { useEffect, useRef } from 'react';

import { CylinderShape, ToneGradient, type Cylinder, type Ring } from './ContourShapes';

const clusters: { side: 'left' | 'right'; cylinders: Cylinder[]; rings: Ring[] }[] = [
    {
        side: 'left',
        cylinders: [
            { x: 120, y: 175, w: 118, h: 150, rotate: -18, tone: 'fire', depth: 14, delay: .15 },
            { x: 238, y: 92, w: 74, h: 96, rotate: 28, tone: 'sea', depth: 24, delay: .45 },
        ],
        rings: [
            { x: 62, y: 72, r: 38, depth: 30, delay: .05 },
            { x: 250, y: 280, r: 26, depth: 20, delay: .6 },
        ],
    },
    {
        side: 'right',
        cylinders: [
            { x: 170, y: 150, w: 104, h: 168, rotate: 68, tone: 'leaf', depth: 16, delay: .3 },
            { x: 92, y: 262, w: 80, h: 70, rotate: -32, tone: 'plum', depth: 26, delay: .6 },
        ],
        rings: [
            { x: 252, y: 70, r: 44, depth: 28, delay: .2 },
            { x: 236, y: 82, r: 22, depth: 34, delay: .4 },
        ],
    },
];

export default function HeroContours() {
    const root = useRef<HTMLDivElement>(null);

    // Start drawing once the browser is idle, so the animation never competes with the first painting.
    useEffect(() => {
        const element = root.current;
        if (!element) return;
        const start = () => element.classList.add('is-drawing');
        if ('requestIdleCallback' in window) {
            const idle = requestIdleCallback(start, { timeout: 1500 });
            return () => cancelIdleCallback(idle);
        }
        const timer = setTimeout(start, 400);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        const element = root.current;
        if (!element || !matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
        let frame = 0;
        const target = { x: 0, y: 0 };
        const current = { x: 0, y: 0 };
        const step = () => {
            current.x += (target.x - current.x) * .08;
            current.y += (target.y - current.y) * .08;
            element.style.setProperty('--px', current.x.toFixed(3));
            element.style.setProperty('--py', current.y.toFixed(3));
            frame = Math.abs(target.x - current.x) + Math.abs(target.y - current.y) > .002 ? requestAnimationFrame(step) : 0;
        };
        const move = (event: PointerEvent) => {
            target.x = event.clientX / innerWidth * 2 - 1;
            target.y = event.clientY / innerHeight * 2 - 1;
            if (!frame) frame = requestAnimationFrame(step);
        };
        addEventListener('pointermove', move, { passive: true });
        return () => {
            removeEventListener('pointermove', move);
            cancelAnimationFrame(frame);
        };
    }, []);

    return (
        <div ref={root} className="hero-contours" aria-hidden="true">
            {clusters.map(cluster => (
                <svg key={cluster.side} className={`hc-cluster hc-cluster--${cluster.side}`} viewBox="0 0 320 340" focusable="false">
                    <defs>
                        {cluster.cylinders.map((cylinder, index) => (
                            <ToneGradient key={index} id={`hc-${cluster.side}-${index}`} tone={cylinder.tone} />
                        ))}
                    </defs>
                    {cluster.rings.map((ring, index) => (
                        <g key={index} className="hc-depth" style={{ '--k': ring.depth, '--d': `${ring.delay}s` } as React.CSSProperties}>
                            <circle className="hc-line" cx={ring.x} cy={ring.y} r={ring.r} pathLength={1} />
                        </g>
                    ))}
                    {cluster.cylinders.map((cylinder, index) => (
                        <CylinderShape key={index} cylinder={cylinder} id={`hc-${cluster.side}-${index}`} />
                    ))}
                </svg>
            ))}
        </div>
    );
}
