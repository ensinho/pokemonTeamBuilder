import { describe, it, expect } from 'vitest';
import {
    normalizeCelebratedBadges,
    mergeCelebratedBadges,
    pickBadgeToCelebrate,
} from './celebratedBadges';

describe('celebratedBadges', () => {
    it('normalizes arrays, sets and ignores junk', () => {
        expect(normalizeCelebratedBadges(['badge_boulder', '', null, 42, 'badge_boulder', ' badge_cascade ']))
            .toEqual(['badge_boulder', 'badge_cascade']);
        expect(normalizeCelebratedBadges(new Set(['a', 'b']))).toEqual(['a', 'b']);
        expect(normalizeCelebratedBadges(null)).toEqual([]);
    });

    it('unions local and remote celebrated badges without duplicates', () => {
        expect(mergeCelebratedBadges(['badge_boulder', 'badge_cascade'], ['badge_cascade', 'badge_thunder']))
            .toEqual(['badge_boulder', 'badge_cascade', 'badge_thunder']);
    });

    it('never re-celebrates a badge already celebrated or present in the pre-action baseline', () => {
        const badges = [
            { id: 'badge_teams_1', category: 'teams', isUnlocked: true },
            { id: 'badge_boulder', category: 'milestone', isUnlocked: true },
            { id: 'badge_cascade', category: 'pokepuzzle', isUnlocked: true },
            { id: 'badge_thunder', category: 'pokepuzzle', isUnlocked: false },
        ];

        // Even if celebrated is empty (new device / wiped storage), baseline prevents old badges from popping
        const result = pickBadgeToCelebrate(badges, {
            celebrated: new Set(),
            baselineUnlocked: new Set(['badge_teams_1', 'badge_boulder', 'badge_cascade']),
            allowedCategories: ['pokepuzzle', 'milestone', 'master', 'streak', 'journey'],
        });
        expect(result.badge).toBeNull();
        expect(result.unlockedIds).toEqual(['badge_teams_1', 'badge_boulder', 'badge_cascade']);
    });

    it('celebrates a badge genuinely unlocked by the action and ignores unrelated categories', () => {
        const badges = [
            { id: 'badge_teams_1', category: 'teams', isUnlocked: true },
            { id: 'badge_boulder', category: 'milestone', isUnlocked: true },
            { id: 'badge_cascade', category: 'pokepuzzle', isUnlocked: true },
        ];

        const result = pickBadgeToCelebrate(badges, {
            celebrated: new Set(['badge_boulder']),
            baselineUnlocked: new Set(['badge_boulder']),
            allowedCategories: ['pokepuzzle', 'milestone', 'master', 'streak', 'journey'],
        });
        expect(result.badge?.id).toBe('badge_cascade');
    });

    it('does not celebrate a badge already recorded as celebrated on another device', () => {
        const badges = [
            { id: 'badge_cascade', category: 'pokepuzzle', isUnlocked: true },
        ];
        const result = pickBadgeToCelebrate(badges, {
            celebrated: new Set(['badge_cascade']),
            baselineUnlocked: new Set(),
            allowedCategories: ['pokepuzzle'],
        });
        expect(result.badge).toBeNull();
    });
});
