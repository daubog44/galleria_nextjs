import { expect, it, vi } from 'vitest';

vi.mock('@/db', () => ({ db: {} }));
vi.mock('@/app/actions', () => ({ getPaintings: vi.fn() }));

it('maps a painting palette to the colour families a visitor would name', async () => {
    const { familiesOf, hexToHsl } = await import('./colour-families');
    expect(Math.round(hexToHsl('#1f5fbf').hue)).toBe(216);
    expect(familiesOf(['#1f5fbf', '#d5b033'])).toEqual(['blu']);
    expect(familiesOf(['#7a7a7a', '#d5b033'])).toEqual(['gialli']);
    expect(familiesOf(['#c81d17'])).toEqual(['rossi']);
    expect(familiesOf(['#7a7a7a', '#f7f7f7'])).toEqual([]);
    expect(familiesOf(['#2f9a4c', '#1f5fbf', '#c81d17'])).toEqual(['verdi']);
});
