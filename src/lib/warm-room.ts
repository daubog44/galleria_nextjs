// Fetch the 3D library and the default room ahead of the tap on "Vista 3D", at full resolution.
const defaultRoomFiles = [
    'models/madia.glb', 'models/ciotola.glb', 'models/pianta.glb',
    'materials/intonaco-color.webp', 'materials/intonaco-normal.webp', 'materials/parquet-color.webp',
    'materials/parquet-normal.webp', 'materials/parquet-roughness.webp', 'materials/lana-color.webp', 'materials/luce-studio.hdr',
];

let warmed = false;

export function warmRoom() {
    if (warmed || typeof window === 'undefined') return;
    warmed = true;
    void import('@/components/artwork-room').catch(() => { warmed = false; });
    for (const file of defaultRoomFiles) void fetch(`/interiors/${file}`, { priority: 'low' } as RequestInit).catch(() => undefined);
}

// On fast connections, warm the room once the page is idle; never with data saver on.
export function warmRoomWhenIdle() {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection?.saveData || (connection?.effectiveType && connection.effectiveType !== '4g')) return () => undefined;
    if ('requestIdleCallback' in window) {
        const idle = requestIdleCallback(warmRoom, { timeout: 4000 });
        return () => cancelIdleCallback(idle);
    }
    const timer = setTimeout(warmRoom, 2500);
    return () => clearTimeout(timer);
}
