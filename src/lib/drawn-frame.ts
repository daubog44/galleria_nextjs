// A hand-drawn frame: four strokes that wobble a little and cross at the corners, different for every painting.
function random(seed: number) {
    let state = seed >>> 0 || 1;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let value = state;
        value = Math.imul(value ^ (value >>> 15), value | 1);
        value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
        return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
}

export function drawnFramePath(seed: number) {
    const next = random(seed * 2654435761);
    const jitter = (amount: number) => (next() - .5) * 2 * amount;
    const f = (value: number) => value.toFixed(2);
    const corners = [[0, 0], [100, 0], [100, 100], [0, 100]].map(([x, y]) => [x + jitter(.8), y + jitter(.8)]);
    return corners.map(([x1, y1], index) => {
        const [x2, y2] = corners[(index + 1) % 4];
        const dx = x2 - x1, dy = y2 - y1;
        const overshoot = 1.2 + next() * 1.6;
        const length = Math.hypot(dx, dy);
        const ux = dx / length, uy = dy / length;
        const start = [x1 - ux * overshoot * next(), y1 - uy * overshoot * next()];
        const end = [x2 + ux * overshoot, y2 + uy * overshoot];
        const bend = jitter(1.1);
        const control = [(x1 + x2) / 2 - uy * bend, (y1 + y2) / 2 + ux * bend];
        return `M${f(start[0])} ${f(start[1])} Q${f(control[0])} ${f(control[1])} ${f(end[0])} ${f(end[1])}`;
    }).join(' ');
}
