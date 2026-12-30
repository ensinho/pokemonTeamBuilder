import { describe, expect, it } from 'vitest';
import { MAX_TRAIL, backStep, normalizeTrail, pathnameOf, resumeTarget, visit, withOffset } from './navTrail';

const walk = (steps) => steps.reduce((trail, step) => visit(trail, step), {});

describe('visit', () => {
    it('starts a pushed page at the top and keeps the offset of the one behind', () => {
        let trail = walk([{ index: 0, path: '/moves?type=fire', action: 'POP' }]);
        trail = withOffset(trail, 0, 700);
        trail = visit(trail, { index: 1, path: '/moves/ember', action: 'PUSH' });
        expect(trail[1]).toEqual({ path: '/moves/ember', y: 0 });
        expect(trail[0]).toEqual({ path: '/moves?type=fire', y: 700 });
    });

    it('remembers a page returned to, and forgets what a new push replaces', () => {
        let trail = walk([
            { index: 0, path: '/meta', action: 'POP' },
            { index: 1, path: '/pokemon/6', action: 'PUSH' },
            { index: 2, path: '/moves/ember', action: 'PUSH' },
        ]);
        trail = withOffset(trail, 0, 1200);
        trail = visit(trail, { index: 0, path: '/meta', action: 'POP' });
        expect(trail[0].y).toBe(1200);
        trail = visit(trail, { index: 1, path: '/types', action: 'PUSH' });
        expect(Object.keys(trail)).toEqual(['0', '1']);
    });

    it('keeps the offset when only the query is replaced, not when the page is', () => {
        const at = withOffset(walk([{ index: 0, path: '/moves', action: 'POP' }]), 0, 300);
        expect(visit(at, { index: 0, path: '/moves?q=in', action: 'REPLACE' })[0].y).toBe(300);
        expect(visit(at, { index: 0, path: '/items', action: 'REPLACE' })[0].y).toBe(0);
    });

    it('is bounded', () => {
        let trail = {};
        for (let index = 0; index < MAX_TRAIL + 20; index += 1) trail = visit(trail, { index, path: '/meta', action: 'PUSH' });
        expect(Object.keys(trail)).toHaveLength(MAX_TRAIL);
    });
});

describe('backStep', () => {
    const trail = walk([
        { index: 0, path: '/', action: 'POP' },
        { index: 1, path: '/pokedex', action: 'PUSH' },
        { index: 2, path: '/pokemon/4', action: 'PUSH' },
        { index: 3, path: '/pokemon/5', action: 'PUSH' },
        { index: 4, path: '/pokemon/6', action: 'PUSH' },
    ]);

    it('is one entry back, with the path it lands on', () => {
        expect(backStep(trail, 1)).toEqual({ steps: -1, path: '/' });
        expect(backStep(trail, 4)).toEqual({ steps: -1, path: '/pokemon/5' });
    });

    it('leaves a run of pages that count as one place', () => {
        expect(backStep(trail, 4, '/pokemon/')).toEqual({ steps: -3, path: '/pokedex' });
        expect(backStep(trail, 2, '/pokemon/')).toEqual({ steps: -1, path: '/pokedex' });
    });

    it('has nowhere to go when the visit began here', () => {
        expect(backStep(trail, 0)).toBeNull();
        const shared = walk([{ index: 0, path: '/pokemon/4', action: 'POP' }, { index: 1, path: '/pokemon/5', action: 'PUSH' }]);
        expect(backStep(shared, 1, '/pokemon/')).toBeNull();
    });

    it('still goes back when the entry was forgotten, without naming it', () => {
        expect(backStep({}, 9)).toEqual({ steps: -1, path: '' });
    });
});

describe('resumeTarget', () => {
    const places = {
        '/moves': { path: '/moves?type=fire', y: 700 },
        '/quiz': { path: '/quiz?daily=1', y: 90 },
    };

    it('returns to a list as it was left', () => {
        expect(resumeTarget(places, '/moves')).toEqual({ path: '/moves?type=fire', y: 700 });
    });

    it('returns to the list, not to the card left open over it', () => {
        expect(resumeTarget({ '/pokedex': { path: '/pokedex?types=fire&peek=charizard', y: 40 } }, '/pokedex'))
            .toEqual({ path: '/pokedex?types=fire', y: 40 });
    });

    it('never replays a one-off query, and opens an unvisited page clean', () => {
        expect(resumeTarget(places, '/quiz')).toEqual({ path: '/quiz', y: 90 });
        expect(resumeTarget(places, '/meta')).toEqual({ path: '/meta', y: 0 });
    });
});

describe('normalizeTrail', () => {
    it('drops anything a stored trail should not hold', () => {
        expect(normalizeTrail({ 0: { path: '/meta', y: 12.6 }, 1: { path: 'https://x.y' }, x: { path: '/a' }, 2: null }))
            .toEqual({ 0: { path: '/meta', y: 13 } });
        expect(normalizeTrail(null)).toEqual({});
        expect(normalizeTrail([])).toEqual({});
    });

    it('reads the pathname out of an app path', () => {
        expect(pathnameOf('/moves?type=fire#x')).toBe('/moves');
        expect(pathnameOf('')).toBe('/');
    });
});
