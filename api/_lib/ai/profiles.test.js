import { describe, it, expect } from 'vitest';

import { CHAMPIONS } from '../challenge/constants.js';
import { CHAMPION_PROFILES, PROFILES, profileFor } from './profiles.js';

describe('profileFor', () => {
    it('gives a champion without an edge the shared profile itself', () => {
        for (const key of Object.keys(PROFILES)) {
            expect(profileFor(key)).toBe(PROFILES[key]);
            expect(profileFor(key, 'cynthia')).toBe(PROFILES[key]);
            expect(profileFor(key, 'blue')).toBe(PROFILES[key]);
        }
    });

    it("merges a champion's edge over the day and keeps the day's key", () => {
        const emerald = profileFor('platinum', 'steven');
        expect(emerald).toMatchObject({ key: 'platinum', T: 1.5, topN: 2, lookahead: null });
        expect(emerald.switching).toBe(PROFILES.platinum.switching);
        expect(profileFor('rematch', 'steven')).toMatchObject({ key: 'rematch', T: 1.5, lookahead: { w: 0.7, K: 4, S: 2 } });
        expect(profileFor('dp', 'steven')).toBe(PROFILES.dp);
        expect(PROFILES.platinum.T).toBe(6);
    });

    it('only names champions and days that exist', () => {
        for (const [championId, edges] of Object.entries(CHAMPION_PROFILES)) {
            expect(CHAMPIONS[championId]).toBeTruthy();
            for (const key of Object.keys(edges)) expect(PROFILES[key]).toBeTruthy();
        }
    });

    it('still refuses an unknown day', () => {
        expect(() => profileFor('emerald', 'steven')).toThrow(/Unknown AI profile/);
    });
});
