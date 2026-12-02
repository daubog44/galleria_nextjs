import { expect, it, vi } from 'vitest';
import { paletteFromPixels } from './artwork-palette';

vi.mock('@/db', () => ({ db: {} }));

it('finds the distinct saturated colours of a painting and its average ground', () => {
    const pixel = (r: number, g: number, b: number, times: number) => Array.from({ length: times }, () => [r, g, b]).flat();
    const data = Buffer.from([...pixel(220, 30, 20, 50), ...pixel(30, 80, 200, 30), ...pixel(240, 200, 30, 10), ...pixel(20, 20, 20, 10)]);
    const palette = paletteFromPixels(data, 3);
    expect(palette?.colors[0]).toBe('#dc1e14');
    expect(palette?.colors).toHaveLength(3);
    expect(palette?.ground).toMatch(/^#[0-9a-f]{6}$/);
    expect(paletteFromPixels(Buffer.from(pixel(128, 128, 128, 4)), 3)?.colors ?? []).toHaveLength(0);
});
