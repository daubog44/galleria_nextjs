import { expect, it } from 'vitest';
import { drawnFramePath } from './drawn-frame';

it('draws a stable, different frame for each painting', () => {
    expect(drawnFramePath(7)).toBe(drawnFramePath(7));
    expect(drawnFramePath(7)).not.toBe(drawnFramePath(8));
    expect(drawnFramePath(7).match(/M/g)).toHaveLength(4);
});
