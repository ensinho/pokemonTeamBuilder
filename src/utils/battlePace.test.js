import { describe, expect, it } from 'vitest';

import { paceFields, percentile } from './battlePace';

describe('battle pace', () => {
    it('takes the nearest-rank percentile', () => {
        expect(percentile([300, 100, 200, 400], 50)).toBe(200);
        expect(percentile([300, 100, 200, 400], 95)).toBe(400);
        expect(percentile([120.6], 95)).toBe(121);
        expect(percentile([], 50)).toBe(null);
    });

    it('summarises a run\'s waits for the finish event', () => {
        expect(paceFields([900, 1100, 1000])).toEqual({ wait_p50: 1000, wait_p95: 1100, waits: 3 });
        expect(paceFields()).toEqual({ wait_p50: null, wait_p95: null, waits: 0 });
    });
});
