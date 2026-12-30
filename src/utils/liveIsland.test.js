import { describe, it, expect } from 'vitest';
import { dayMood, gameOfPath, isGamesPath, islandBand, pickLive, tucksIntoDock } from './liveIsland';

const battle = { id: 'b1', name: 'Bia', count: 1 };
const quiz = { found: 7, total: 10, list: 'Johto' };
const puzzle = { attempts: 3, max: 8, n: 412 };

describe('pickLive', () => {
    it('shows nothing when nothing is live', () => {
        expect(pickLive({ path: '/' })).toBe(null);
    });

    it('puts the friend waiting first', () => {
        expect(pickLive({ battle, quiz, puzzle, path: '/pokedex' }).kind).toBe('battle');
        expect(pickLive({ quiz, puzzle, path: '/pokedex' }).kind).toBe('quiz');
        expect(pickLive({ puzzle, receipt: { news: 3 }, path: '/pokedex' }).kind).toBe('puzzle');
    });

    it('never shows a thing on its own page, and steps aside for the coach and the console', () => {
        expect(pickLive({ quiz, path: '/quiz' })).toBe(null);
        expect(pickLive({ battle, quiz, path: '/battles' }).kind).toBe('quiz');
        expect(pickLive({ receipt: { news: 1 }, path: '/' })).toBe(null);
        expect(pickLive({ battle, coach: true, path: '/pokedex' })).toBe(null);
        expect(pickLive({ battle, path: '/challenge' })).toBe(null);
        expect(pickLive({ quiz, path: '/battles/b1' })).toBe(null);
    });

    it('keeps a started game only while it is half-way', () => {
        expect(pickLive({ quiz: { found: 0, total: 10 }, path: '/' })).toBe(null);
        expect(pickLive({ quiz: { found: 10, total: 10 }, path: '/' })).toBe(null);
        expect(pickLive({ puzzle: { attempts: 8, max: 8 }, path: '/' })).toBe(null);
    });

    it('is always there inside the games, holding the day (Enzo, 2026-11-17)', () => {
        const day = { played: 2, total: 4 };
        for (const path of ['/quiz', '/pokepuzzle', '/tier-list']) {
            expect(pickLive({ day, quiz, path }), path).toMatchObject({ kind: 'day', played: 2, total: 4 });
        }
        // /games already displays all four games and the day's belt, so no redundant day island
        expect(pickLive({ day, path: '/games' })).toBe(null);
        // a friend waiting still comes first (including on /games)
        expect(pickLive({ day, battle, path: '/quiz' }).kind).toBe('battle');
        expect(pickLive({ day, battle, path: '/games' }).kind).toBe('battle');
        // the receipt rides along in the day's card
        expect(pickLive({ day, receipt: { news: 1 }, path: '/quiz' }).receipt).toBe(true);
        // not in the Champion's console, not beside the coach, not outside the games
        expect(pickLive({ day, path: '/challenge' })).toBe(null);
        expect(pickLive({ day, coach: true, path: '/quiz' })).toBe(null);
        expect(pickLive({ day, path: '/pokedex' })).toBe(null);
        // put away, it comes back when the day moves
        const first = pickLive({ day, path: '/quiz' });
        expect(pickLive({ day, path: '/quiz', dismissed: { day: first.sig } })).toBe(null);
        expect(pickLive({ day: { played: 3, total: 4 }, path: '/quiz', dismissed: { day: first.sig } }).kind).toBe('day');
    });

    it('reads the day for his face and the page for its game', () => {
        expect(dayMood({ played: 0, total: 4 })).toBe('determinado');
        expect(dayMood({ played: 2, total: 4 })).toBe('feliz');
        expect(dayMood({ played: 4, total: 4 })).toBe('orgulhoso');
        expect(gameOfPath('/tier-list')).toBe('tierList');
        expect(gameOfPath('/games')).toBe(null);
        expect(isGamesPath('/quiz')).toBe(true);
        expect(isGamesPath('/games')).toBe(false);
        expect(isGamesPath('/quizzes')).toBe(false);
    });

    it('stays away once put away, until it changes', () => {
        const first = pickLive({ quiz, path: '/' });
        expect(pickLive({ quiz, path: '/', dismissed: { quiz: first.sig } })).toBe(null);
        expect(pickLive({ quiz: { ...quiz, found: 8 }, path: '/', dismissed: { quiz: first.sig } }).kind).toBe('quiz');
    });
});

describe('tucksIntoDock', () => {
    const over = { kind: 'day', hasTab: true, covers: true };

    it('puts the day in the Jogos tab only while it would cover the page\'s action', () => {
        expect(tucksIntoDock(over)).toBe(true);
        expect(tucksIntoDock({ ...over, covers: false })).toBe(false);
    });

    it('never hides a friend\'s battle, an open card, or the day when the dock has no Jogos tab', () => {
        expect(tucksIntoDock({ ...over, kind: 'battle' })).toBe(false);
        expect(tucksIntoDock({ ...over, open: true })).toBe(false);
        expect(tucksIntoDock({ ...over, hasTab: false })).toBe(false);
        expect(tucksIntoDock()).toBe(false);
    });
});

describe('islandBand', () => {
    it('crops the scroller to the pill and a little air around it', () => {
        const root = { top: 56, right: 390, bottom: 844, left: 0 };
        expect(islandBand(root, { top: 723, right: 285, bottom: 761, left: 105 })).toBe('-659px -97px -75px -97px');
    });

    it('never grows the scroller', () => {
        const root = { top: 0, right: 100, bottom: 100, left: 0 };
        expect(islandBand(root, { top: 4, right: 100, bottom: 100, left: 0 })).toBe('0px 0px 0px 0px');
    });
});
