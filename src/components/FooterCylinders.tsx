import { CylinderShape, ToneGradient, type Cylinder, tones } from './ContourShapes';

// A quiet row of Gianmi's cylinders closing every page; it draws itself as the footer comes into view.
const row: Cylinder[] = [
    { x: 40, y: 46, w: 44, h: 52, rotate: -70, tone: 'fire', depth: 0, delay: 0 },
    { x: 110, y: 40, w: 34, h: 40, rotate: 18, tone: 'sea', depth: 0, delay: .1 },
    { x: 168, y: 48, w: 48, h: 46, rotate: 84, tone: 'leaf', depth: 0, delay: .2 },
    { x: 236, y: 38, w: 30, h: 44, rotate: -24, tone: 'plum', depth: 0, delay: .3 },
    { x: 292, y: 46, w: 40, h: 48, rotate: 62, tone: 'fire', depth: 0, delay: .4 },
];

export default function FooterCylinders() {
    return (
        <svg className="footer-cylinders" viewBox="0 0 330 84" aria-hidden="true" focusable="false">
            <defs>
                {(Object.keys(tones) as (keyof typeof tones)[]).map(tone => <ToneGradient key={tone} id={`fc-${tone}`} tone={tone} />)}
            </defs>
            {row.map((cylinder, index) => <CylinderShape key={index} cylinder={cylinder} id={`fc-${cylinder.tone}`} />)}
        </svg>
    );
}
