import { expect, it, vi } from 'vitest';
import { formatOf } from './artwork-formats';

vi.mock('@/app/actions', () => ({ getPaintings: vi.fn() }));
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));

it('prefers the measured size and falls back to the photo', () => {
    expect(formatOf({ width: 100, height: 70, imageSize: { width: 600, height: 900 } })).toBe('orizzontali');
    expect(formatOf({ width: null, height: null, imageSize: { width: 600, height: 900 } })).toBe('verticali');
    expect(formatOf({ width: 50, height: 52 })).toBe('quadrati');
    expect(formatOf({ width: null, height: null, imageSize: null })).toBeNull();
});
