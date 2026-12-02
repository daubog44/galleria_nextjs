// How close two palettes are, by perceived colour: each colour of one is matched with the nearest of the
// other (both ways, weighted towards the dominant colours) in CIELAB, where distances follow the eye.

function toLab(hex: string) {
    const [r, g, b] = [1, 3, 5].map(index => {
        const channel = parseInt(hex.slice(index, index + 2), 16) / 255;
        return channel > .04045 ? ((channel + .055) / 1.055) ** 2.4 : channel / 12.92;
    });
    const f = (t: number) => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
    const x = f((r * .4124 + g * .3576 + b * .1805) / .95047);
    const y = f(r * .2126 + g * .7152 + b * .0722);
    const z = f((r * .0193 + g * .1192 + b * .9505) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

function oneWay(from: number[][], to: number[][]) {
    let total = 0, weights = 0;
    from.forEach((colour, index) => {
        const weight = 1 / (index + 1);
        total += weight * Math.min(...to.map(other => Math.hypot(colour[0] - other[0], colour[1] - other[1], colour[2] - other[2])));
        weights += weight;
    });
    return total / weights;
}

export function paletteDistance(a: string[], b: string[]) {
    if (!a.length || !b.length) return Infinity;
    const labA = a.map(toLab), labB = b.map(toLab);
    return (oneWay(labA, labB) + oneWay(labB, labA)) / 2;
}
