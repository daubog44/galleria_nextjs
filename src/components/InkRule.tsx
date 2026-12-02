// A hand-drawn ink stroke, like the contours in Gianmi's paintings.
const strokes = [
    'M3 9 C 38 4, 70 12, 112 7 S 186 3, 237 8',
    'M3 7 C 44 11, 88 3, 130 8 S 200 11, 237 6',
    'M3 8 C 30 5, 64 10, 104 8 S 170 4, 237 9',
];

export default function InkRule({ variant = 0, className = '' }: { variant?: number; className?: string }) {
    return (
        <svg className={`ink-rule ${className}`} viewBox="0 0 240 14" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d={strokes[variant % strokes.length]} pathLength={1} />
        </svg>
    );
}
