import { describe, expect, it } from 'vitest';

import { nearMiss } from './nearMiss';

const out = (n) => [`|switch|p2a: M${n}|Mon${n}, L50|100/100`, `|faint|p2a: M${n}`];

describe('nearMiss', () => {
    it('names the last one standing, and how low it was', () => {
        const lines = [
            ...[1, 2, 3, 4, 5].flatMap(out),
            '|switch|p2a: Metagross|Metagross, L50|100/100',
            '|detailschange|p2a: Metagross|Metagross-Mega, L50',
            '|-damage|p2a: Metagross|12/100',
        ];
        expect(nearMiss(lines)).toEqual({ key: 'challenge.nearMiss.lastLow', params: { species: 'Mega Metagross', pct: 12 } });
        const healthy = [...lines.slice(0, -1), '|-damage|p2a: Metagross|70/100'];
        expect(nearMiss(healthy)).toEqual({ key: 'challenge.nearMiss.lastOne', params: { species: 'Mega Metagross' } });
    });

    it('says one was left without naming one that never came out', () => {
        expect(nearMiss([1, 2, 3, 4, 5].flatMap(out))).toEqual({ key: 'challenge.nearMiss.lastHidden', params: {} });
    });

    it('counts knock-outs from three on, and says nothing about a rout', () => {
        expect(nearMiss([1, 2, 3].flatMap(out))).toEqual({ key: 'challenge.nearMiss.kos', params: { n: 3, total: 6 } });
        expect(nearMiss([1].flatMap(out))).toBe(null);
        expect(nearMiss([])).toBe(null);
    });

    it('reads the last sliver the bar shows (the format never sends less than 1%)', () => {
        const lines = [...[1, 2, 3, 4, 5].flatMap(out), '|switch|p2a: Lucky|Chansey, L50|100/100', '|-damage|p2a: Lucky|1/100'];
        expect(nearMiss(lines)).toEqual({ key: 'challenge.nearMiss.lastLow', params: { species: 'Chansey', pct: 1 } });
    });
});
