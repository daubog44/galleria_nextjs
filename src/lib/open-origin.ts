// Where the visitor touched an artwork, so its dialog can open from that point.
export const openOrigin = { x: 0, y: 0, at: 0 };

export function recordOpenOrigin(x: number, y: number) {
    openOrigin.x = x;
    openOrigin.y = y;
    openOrigin.at = performance.now();
}
