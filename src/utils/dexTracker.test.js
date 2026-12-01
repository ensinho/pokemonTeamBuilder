import { describe, it, expect } from 'vitest';
import {
    NATIONAL_DEX_KEY,
    dexKeyForGame,
    normalizeDexTracker,
    mergeDexTrackers,
    getDexStatus,
    setDexStatus,
    cycleDexStatus,
    countDexProgress,
    matchesDexFilter,
} from './dexTracker';

describe('dexTracker', () => {
    it('tracks separate games independently (e.g. Emerald vs FireRed)', () => {
        let store = normalizeDexTracker(null);
        store = setDexStatus(store, 'ruby-sapphire-emerald', 252, 'caught', 100);
        store = setDexStatus(store, 'ruby-sapphire-emerald', 255, 'seen', 101);
        store = setDexStatus(store, 'firered-leafgreen', 1, 'caught', 102);

        expect(getDexStatus(store, 'ruby-sapphire-emerald', 252)).toBe('caught');
        expect(getDexStatus(store, 'ruby-sapphire-emerald', 255)).toBe('seen');
        expect(getDexStatus(store, 'ruby-sapphire-emerald', 1)).toBe('none');

        expect(getDexStatus(store, 'firered-leafgreen', 1)).toBe('caught');
        expect(getDexStatus(store, 'firered-leafgreen', 252)).toBe('none');

        const emeraldCounts = countDexProgress(store, 'ruby-sapphire-emerald', [252, 255, 258]);
        expect(emeraldCounts).toEqual({ caught: 1, seen: 2, total: 3, caughtPct: 33, seenPct: 67 });

        const fireRedCounts = countDexProgress(store, 'firered-leafgreen', [1, 4, 7]);
        expect(fireRedCounts).toEqual({ caught: 1, seen: 1, total: 3, caughtPct: 33, seenPct: 33 });
    });

    it('cycles none -> seen -> caught -> none and ensures caught implies seen', () => {
        let store = normalizeDexTracker(null);
        expect(dexKeyForGame('all')).toBe(NATIONAL_DEX_KEY);

        store = cycleDexStatus(store, 'all', 25, 10);
        expect(getDexStatus(store, 'all', 25)).toBe('seen');

        store = cycleDexStatus(store, 'all', 25, 20);
        expect(getDexStatus(store, 'all', 25)).toBe('caught');
        expect(store.games.national.seen).toContain(25);
        expect(store.games.national.caught).toContain(25);

        store = cycleDexStatus(store, 'all', 25, 30);
        expect(getDexStatus(store, 'all', 25)).toBe('none');
        expect(store.games.national.seen).not.toContain(25);
        expect(store.games.national.caught).not.toContain(25);
    });

    it('merges local and remote trackers per game by latest updatedAt', () => {
        const local = setDexStatus(normalizeDexTracker(null), 'ruby-sapphire-emerald', 252, 'caught', 500);
        let remote = setDexStatus(normalizeDexTracker(null), 'ruby-sapphire-emerald', 255, 'seen', 200);
        remote = setDexStatus(remote, 'firered-leafgreen', 4, 'caught', 600);

        const merged = mergeDexTrackers(local, remote);
        // Emerald newer locally -> keeps local
        expect(getDexStatus(merged, 'ruby-sapphire-emerald', 252)).toBe('caught');
        expect(getDexStatus(merged, 'ruby-sapphire-emerald', 255)).toBe('none');
        // FireRed only on remote -> kept
        expect(getDexStatus(merged, 'firered-leafgreen', 4)).toBe('caught');
    });

    it('filters statuses correctly', () => {
        expect(matchesDexFilter('none', 'all')).toBe(true);
        expect(matchesDexFilter('caught', 'caught')).toBe(true);
        expect(matchesDexFilter('seen', 'caught')).toBe(false);
        expect(matchesDexFilter('caught', 'seen')).toBe(true);
        expect(matchesDexFilter('seen', 'seen')).toBe(true);
        expect(matchesDexFilter('none', 'missing')).toBe(true);
        expect(matchesDexFilter('seen', 'missing')).toBe(true);
        expect(matchesDexFilter('caught', 'missing')).toBe(false);
    });
});
