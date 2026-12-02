import { describe, expect, it } from 'vitest';
import { paletteDistance } from './colour-similarity';

describe('paletteDistance', () => {
    it('is zero for the same palette and grows with different colours', () => {
        const reds = ['#c81d17', '#f2c81f'];
        expect(paletteDistance(reds, reds)).toBe(0);
        expect(paletteDistance(reds, ['#d02a1c', '#eec52a'])).toBeLessThan(paletteDistance(reds, ['#1f5fbf', '#2f9a4c']));
    });

    it('treats a missing palette as unrelated', () => {
        expect(paletteDistance([], ['#000000'])).toBe(Infinity);
    });
});
