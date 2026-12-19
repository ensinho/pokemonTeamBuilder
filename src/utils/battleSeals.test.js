import { describe, expect, it } from 'vitest';

import { SEALS } from '../../api/_lib/challenge/seals.js';
import { SEAL_IDS, resultSeals, sealTally } from './battleSeals';

describe('battle seals on the client', () => {
    it('lists the server\'s seals, in its order', () => {
        expect(SEAL_IDS).toEqual(SEALS);
    });

    it('reads a result\'s seals: known ids, in order', () => {
        expect(resultSeals({ seals: ['megaBreaker', 'junk', 'flawless'] })).toEqual(['flawless', 'megaBreaker']);
        expect(resultSeals(null)).toEqual([]);
    });

    it('reads a profile\'s tally: positive whole counts only', () => {
        expect(sealTally({ swift: 3, flawless: 0, megaBreaker: 1.5, other: 4 })).toEqual([['swift', 3]]);
        expect(sealTally({})).toBe(null);
        expect(sealTally('x')).toBe(null);
    });
});
