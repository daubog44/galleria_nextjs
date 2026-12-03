import { expect, it } from 'vitest';
import { score, terms } from './search-terms';

it('folds accents, drops filler words and stems plurals', () => {
    expect(terms('Quadri rossi con città')).toEqual(['ross', 'citt']);
    expect(score('Cilindri rosse su fondo blu', terms('rosso'))).toBeGreaterThan(0);
    expect(score('Figure umane', terms('figura'))).toBeGreaterThan(0);
});
