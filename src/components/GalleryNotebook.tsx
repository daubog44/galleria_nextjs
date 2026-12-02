'use client';

import Link from 'next/link';
import { useEffect, useState, type RefObject } from 'react';
import { artQuotes } from '@/components/ArtQuote';
import { criticalNotes } from '@/lib/artist-profile';
import type { GalleryPainting } from '@/lib/gallery-page';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { paintingPath } from '@/lib/public-paths';

// Words that travel with the paintings: painters Gianmi speaks with, and critics who wrote about him.
const notes = [
    ...Object.values(artQuotes).map(quote => ({ text: quote.text, author: quote.author })),
    ...criticalNotes.slice(0, 2).map(note => ({ text: note.quote, author: note.author })),
];

const strokes = [
    'M4 11 C 26 5, 58 15, 96 8',
    'M3 9 C 34 14, 66 4, 97 11',
    'M5 10 C 30 7, 62 13, 95 9',
    'M4 8 C 28 12, 70 6, 96 12',
];

// Desktop only: an artist's notebook beside the wall, following the painting in front of the visitor.
export default function GalleryNotebook({ paintings, container }: { paintings: GalleryPainting[]; container: RefObject<HTMLElement | null> }) {
    const [index, setIndex] = useState(0);

    useEffect(() => {
        const root = container.current;
        if (!root || typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                const position = Number((entry.target as HTMLElement).dataset.index);
                if (Number.isInteger(position)) setIndex(position);
            }
        }, { rootMargin: '-42% 0px -52% 0px' });
        const items = Array.from(root.querySelectorAll<HTMLElement>('#gallery-works > li'));
        items.forEach((item, position) => {
            item.dataset.index = String(position);
            observer.observe(item);
        });
        return () => observer.disconnect();
    }, [container, paintings]);

    const painting = paintings[Math.min(index, paintings.length - 1)];
    if (!painting) return null;
    const title = paintingDisplayTitle(painting);
    const note = notes[painting.id % notes.length];
    const colours = painting.palette?.length ? painting.palette : [];

    return (
        <aside className="gallery-notebook" aria-label="Taccuino della galleria">
            <div className="gallery-notebook-page" key={painting.id}>
                <svg className="gallery-notebook-sketch" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
                    <path d="M30 34 L30 88 A30 11 0 0 0 90 88 L90 34" pathLength={1} />
                    <ellipse cx="60" cy="34" rx="30" ry="11" pathLength={1} />
                    <circle cx="92" cy="26" r="12" pathLength={1} />
                </svg>
                <p className="gallery-notebook-title">{title}</p>
                {colours.length > 0 && (
                    <svg className="gallery-notebook-colours" viewBox={`0 0 100 ${colours.length * 9 + 6}`} preserveAspectRatio="none" role="img"
                        aria-label={`Colori di «${title}»`}>
                        {colours.map((colour, position) => (
                            <path key={colour} d={strokes[position % strokes.length]} stroke={colour}
                                transform={`translate(0 ${position * 9 - 4})`} pathLength={1} style={{ animationDelay: `${.15 + position * .12}s` }} />
                        ))}
                    </svg>
                )}
                <Link href={paintingPath(painting)} scroll={false} prefetch={false} className="gallery-text-link">Apri l’opera</Link>
                <blockquote className="gallery-notebook-note">
                    <p>«{note.text}»</p>
                    <footer>{note.author}</footer>
                </blockquote>
            </div>
        </aside>
    );
}
