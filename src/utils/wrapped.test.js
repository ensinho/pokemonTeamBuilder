import { describe, expect, it } from 'vitest';
import {
    ARCHETYPES,
    buildWrapped,
    daysTier,
    inYear,
    pickArchetype,
    pokemonLabel,
    posterFigures,
    teamsOfYear,
    topPokemon,
    topType,
    WRAPPED_IMAGE,
    wrappedFileName,
    wrappedImageLayout,
    wrappedPostText,
    wrappedSeason,
} from './wrapped';
import { MOODS, POSES } from './mascot/catalog';
import { SEQ as MOTIONS } from './mascot/motion';

const garchomp = { id: 445, name: 'garchomp', types: ['dragon', 'ground'] };
const rotom = { id: 479, name: 'rotom', types: ['electric', 'ghost'] };
const gengar = { id: 94, name: 'gengar', types: ['ghost', 'poison'] };
const dragonite = { id: 149, name: 'dragonite', types: ['dragon', 'flying'] };

describe('wrappedSeason', () => {
    it('opens in December and through January 15, telling the year that ends', () => {
        expect(wrappedSeason(new Date(2026, 11, 3))).toEqual({ year: 2026, open: true });
        expect(wrappedSeason(new Date(2027, 0, 15))).toEqual({ year: 2026, open: true });
        expect(wrappedSeason(new Date(2027, 0, 16))).toEqual({ year: 2027, open: false });
        expect(wrappedSeason(new Date(2026, 10, 30))).toEqual({ year: 2026, open: false });
    });
});

describe('year scoping', () => {
    it('counts undated records and those of the year, not other years', () => {
        expect(inYear(undefined, 2026)).toBe(true);
        expect(inYear('2026-05-01T10:00:00Z', 2026)).toBe(true);
        expect(inYear(Date.UTC(2025, 5, 1), 2026)).toBe(false);
        expect(inYear({ seconds: Date.UTC(2026, 3, 1) / 1000 }, 2026)).toBe(true);
        const teams = [{ updatedAt: '2026-03-01T00:00:00Z' }, { updatedAt: '2025-03-01T00:00:00Z' }, {}];
        expect(teamsOfYear(teams, 2026)).toHaveLength(2);
    });
});

describe('topPokemon', () => {
    it('weighs team slots over the bench, the partner and favourites, once per team', () => {
        const top = topPokemon({
            teams: [{ pokemons: [garchomp, garchomp, rotom] }, { pokemons: [garchomp] }],
            currentTeam: [gengar],
            favorites: [dragonite.id, gengar.id],
            partnerId: gengar.id,
            index: new Map([[149, { name: 'dragonite', types: ['dragon', 'flying'] }]]),
        });
        expect(top.map((p) => p.id)).toEqual([445, 94, 479, 149]);
        expect(top[0]).toMatchObject({ teams: 2, score: 6 });
        expect(top[3].name).toBe('dragonite');
    });

    it('drops an id it cannot name and breaks ties by Pokédex number', () => {
        const top = topPokemon({ favorites: [999999, 479, 94] });
        expect(top).toEqual([]);
        const named = topPokemon({ favorites: [479, 94], index: new Map([[479, rotom], [94, gengar]]) });
        expect(named.map((p) => p.id)).toEqual([94, 479]);
    });
});

describe('topType', () => {
    it('finds the type most members share, with its share', () => {
        const type = topType({ teams: [{ pokemons: [garchomp, dragonite, rotom] }], currentTeam: [gengar] });
        expect(type).toMatchObject({ type: 'dragon', members: 2, total: 4, share: 50 });
        expect(['ghost']).toContain(type.runnerUp);
    });
    it('is null without members', () => {
        expect(topType({})).toBeNull();
    });
});

describe('pickArchetype', () => {
    it('is the Rookie for a quiet year', () => {
        expect(pickArchetype({ activeDays: 2 }).id).toBe('rookie');
    });
    it('follows what the trainer did most', () => {
        expect(pickArchetype({ challengeWins: 12 }).id).toBe('champion');
        expect(pickArchetype({ teams: 8 }).id).toBe('strategist');
        expect(pickArchetype({ puzzleWins: 20, quizzes: 3 }).id).toBe('puzzler');
        expect(pickArchetype({ bestStreak: 30, activeDays: 60 }).id).toBe('loyal');
        expect(pickArchetype({ favorites: 40 }).id).toBe('collector');
    });
    it('names a real mood, pose and artwork for every archetype', () => {
        for (const a of Object.values(ARCHETYPES)) {
            expect(MOODS[a.mood], a.id).toBeTruthy();
            expect(POSES[a.pose], a.id).toBeTruthy();
            expect(a.art).toBeGreaterThan(0);
        }
    });
});

describe('daysTier', () => {
    it('names the year in words, never below ten days', () => {
        expect(daysTier(5)).toBeNull();
        expect(daysTier(10)).toBe('visitor');
        expect(daysTier(61)).toBe('regular');
        expect(daysTier(365)).toBe('legend');
    });
});

describe('buildWrapped', () => {
    const full = {
        name: 'Enzo',
        stats: {
            activeDays: 80, bestStreak: 21, currentStreak: 4, pokepuzzleWins: 30, completedQuizzesCount: 5, perfectQuizzesCount: 2,
            challenge: { wins: 14, winsBy: { cynthia: 9, blue: 5 }, flawlessWins: 2, sweepDays: 1 },
        },
        savedTeams: [{ updatedAt: '2026-08-01T00:00:00Z', pokemons: [garchomp, rotom, gengar] }],
        favorites: new Set([445, 94]),
        partnerId: 94,
        level: 23,
        badges: 18,
        badgesTotal: 60,
        checkins: 70,
        fullDays: 9,
    };

    it('tells a full year in order, ending on the archetype and the poster', () => {
        const wrapped = buildWrapped(full, { year: 2026 });
        expect(wrapped.slides.map((s) => s.id)).toEqual(['intro', 'days', 'champion', 'games', 'teams', 'pokemon', 'type', 'level', 'archetype', 'summary']);
        expect(wrapped.slides.at(-1).ms).toBe(Infinity);
        expect(wrapped.pokemon[0].id).toBe(94); // team + partner + favourite
        expect(wrapped.type.type).toBe('ghost');
    });

    it('leaves out what a guest has not done, never a zero', () => {
        const wrapped = buildWrapped({ stats: { activeDays: 1 } }, { year: 2026 });
        expect(wrapped.slides.map((s) => s.id)).toEqual(['intro', 'days', 'level', 'archetype', 'summary']);
        expect(wrapped.archetype.id).toBe('rookie');
        expect(wrapped.figures.level).toBe(1);
    });

    it('asks the mascot only for moods, poses and sequences that exist', () => {
        const wrapped = buildWrapped(full, { year: 2026 });
        for (const slide of wrapped.slides) {
            expect(MOODS[slide.mood], slide.id).toBeTruthy();
            expect(POSES[slide.pose], slide.id).toBeTruthy();
            expect(MOTIONS[slide.play], slide.id).toBeTruthy();
        }
    });

    it('prefers the year\'s quiz runs over the lifetime count when they exist', () => {
        const wrapped = buildWrapped({
            ...full,
            quizRuns: [
                { updatedAt: Date.UTC(2026, 1, 1), isComplete: true, bestAccuracy: 100 },
                { updatedAt: Date.UTC(2025, 1, 1), isComplete: true, bestAccuracy: 100 },
            ],
        }, { year: 2026 });
        expect(wrapped.figures.quizzes).toBe(1);
        expect(wrapped.figures.perfectQuizzes).toBe(1);
    });
});

describe('posterFigures', () => {
    it('always has four figures, the year\'s first', () => {
        const quiet = buildWrapped({ stats: {} }, { year: 2026 });
        expect(posterFigures(quiet).map((f) => f.key)).toEqual(['level', 'badges', 'favorites', 'activeDays']);
        const busy = buildWrapped({ stats: { activeDays: 9, bestStreak: 3, pokepuzzleWins: 2, challenge: { wins: 1 } } }, { year: 2026 });
        expect(posterFigures(busy).map((f) => f.key)).toEqual(['activeDays', 'bestStreak', 'challengeWins', 'puzzleWins']);
    });
});

describe('the poster image', () => {
    for (const format of ['story', 'post']) {
        it(`keeps its bands apart and inside the ${format} frame`, () => {
            const l = wrappedImageLayout(format);
            expect(l.width).toBe(WRAPPED_IMAGE[format].width);
            expect(l.art.top).toBeGreaterThanOrEqual(l.head.top + l.head.height);
            expect(l.title.top).toBeGreaterThanOrEqual(l.art.top + l.art.size);
            expect(l.columns.top).toBeGreaterThanOrEqual(l.title.top + l.title.height);
            expect(l.footer.top).toBeGreaterThanOrEqual(l.columns.top + l.columns.height);
            expect(l.footer.top + l.footer.height).toBeLessThanOrEqual(l.height);
        });
    }
    it('names its files and its words', () => {
        expect(wrappedFileName(2026)).toBe('pokemonbuilder-wrapped-2026.png');
        expect(wrappedFileName(2026, 'post')).toBe('pokemonbuilder-wrapped-2026-post.png');
        const t = (key, p = {}) => `${key}:${Object.values(p).join('|')}`;
        const wrapped = buildWrapped({ stats: {}, favorites: [94], index: new Map([[94, gengar]]) }, { year: 2026 });
        expect(wrappedPostText(t, wrapped)).toContain('wrapped.share.postWithTop');
        expect(pokemonLabel('mr-mime')).toBe('Mr Mime');
    });
});
