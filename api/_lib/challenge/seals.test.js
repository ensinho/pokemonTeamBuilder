import { describe, expect, it } from 'vitest';

import { SEALS, nextSealCounts, sealsOf } from './seals.js';

const LOG = [
    '|switch|p1a: Garchomp|Garchomp, L50, M|183/183',
    '|switch|p2a: Skarmory|Skarmory, L50, F|100/100',
    '|turn|1',
    '|move|p1a: Garchomp|Fire Fang|p2a: Skarmory',
    '|faint|p2a: Skarmory',
];

describe('sealsOf', () => {
    it('earns nothing on a loss', () => {
        expect(sealsOf(LOG, { won: false, turns: 3, championMega: true })).toEqual([]);
    });

    it('stamps a clean, quick win against a Mega, in SEALS order', () => {
        expect(sealsOf(LOG, { won: true, turns: 8, championMega: true })).toEqual(SEALS);
    });

    it('loses flawless to any faint of the player\'s, swift past ten turns', () => {
        const fainted = [...LOG, '|faint|p1a: Garchomp'];
        expect(sealsOf(fainted, { won: true, turns: 11, championMega: false })).toEqual([]);
        expect(sealsOf(LOG, { won: true, turns: 10, championMega: false })).toEqual(['flawless', 'swift']);
    });

    it('gives megaBreaker only against a Mega, and only without the player\'s own', () => {
        const ownMega = [...LOG, '|-mega|p1a: Garchomp|Garchomp|Garchompite'];
        expect(sealsOf(ownMega, { won: true, turns: 20, championMega: true })).toEqual(['flawless']);
        // Her Mega Evolving is no reason to lose it.
        const herMega = [...LOG, '|-mega|p2a: Metagross|Metagross|Metagrossite'];
        expect(sealsOf(herMega, { won: true, turns: 20, championMega: true })).toEqual(['flawless', 'megaBreaker']);
    });
});

describe('nextSealCounts', () => {
    it('adds one per seal earned and keeps only known, whole counts', () => {
        expect(nextSealCounts(null, ['swift'])).toEqual({ swift: 1 });
        expect(nextSealCounts({ swift: 2, flawless: 1, junk: 9, megaBreaker: -4 }, ['swift', 'megaBreaker'])).toEqual({ flawless: 1, swift: 3, megaBreaker: 1 });
    });
});
