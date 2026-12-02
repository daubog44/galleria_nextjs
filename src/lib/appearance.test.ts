import { expect, it } from 'vitest';
import { defaultAppearance, normaliseAppearance } from './appearance';

it('keeps valid choices and falls back to defaults for anything else', () => {
    expect(normaliseAppearance(null)).toEqual(defaultAppearance);
    expect(normaliseAppearance({ accent: 'cadmio', columns: 4, wall: false, theme: 'dark' }))
        .toMatchObject({ accent: 'cadmio', columns: 4, wall: false, theme: 'dark', frames: 'drawn' });
    expect(normaliseAppearance({ frames: 'contour' }).frames).toBe('contour');
    expect(normaliseAppearance({ frames: false }).frames).toBe('contour');
    expect(normaliseAppearance({ accent: 'fucsia', columns: 9, wall: 'no', motion: 'fast' })).toEqual(defaultAppearance);
});
