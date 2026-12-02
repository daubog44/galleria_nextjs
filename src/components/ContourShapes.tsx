// Cylinders and ovals drawn like Gianmi's paintings: ink contour first, then the colour.
export type Cylinder = { x: number; y: number; w: number; h: number; rotate: number; tone: keyof typeof tones; depth: number; delay: number };
export type Ring = { x: number; y: number; r: number; depth: number; delay: number };

export const tones = {
    fire: ['#c81d17', '#ef6a1d', '#f7c33a'],
    sea: ['#123f9c', '#1f7fd1', '#8fd3f0'],
    leaf: ['#1f6e3a', '#47a843', '#d9e04a'],
    plum: ['#4b2a8a', '#9a3fa8', '#f08bb8'],
} as const;

export function CylinderShape({ cylinder, id }: { cylinder: Cylinder; id: string }) {
    const { w, h, rotate } = cylinder;
    const rx = w / 2;
    const ry = w / 5;
    const body = `M ${-rx} 0 L ${-rx} ${h} A ${rx} ${ry} 0 0 0 ${rx} ${h} L ${rx} 0`;
    return (
        <g className="hc-depth" style={{ '--k': cylinder.depth, '--d': `${cylinder.delay}s` } as React.CSSProperties}>
            <g transform={`translate(${cylinder.x} ${cylinder.y}) rotate(${rotate}) translate(0 ${-h / 2})`}>
                <path className="hc-fill" d={`${body} A ${rx} ${ry} 0 0 0 ${-rx} 0 Z`} fill={`url(#${id})`} />
                <ellipse className="hc-fill hc-cap" cx="0" cy="0" rx={rx} ry={ry} />
                <path className="hc-line" d={body} pathLength={1} />
                <ellipse className="hc-line" cx="0" cy="0" rx={rx} ry={ry} pathLength={1} />
            </g>
        </g>
    );
}

export function ToneGradient({ id, tone }: { id: string; tone: keyof typeof tones }) {
    return (
        <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
            {tones[tone].map((color, stop, all) => <stop key={color} offset={stop / (all.length - 1)} stopColor={color} />)}
        </linearGradient>
    );
}
