import { describe, it, expect } from 'vitest';
import { mergeTeamRankings, moveInRanking, normalizeTeamRanking, rankTeams, sortTeams, teamFigures } from './teamSort';

const INDEX = new Map([
    [6, { id: 6, types: ['fire', 'flying'], baseStats: { hp: 78, attack: 84, defense: 78, 'special-attack': 109, 'special-defense': 85, speed: 100 } }],
    [25, { id: 25, types: ['electric'], baseStats: { hp: 35, attack: 55, defense: 40, 'special-attack': 50, 'special-defense': 50, speed: 90 } }],
]);
const TEAMS = [
    { id: 'new', name: 'time 10', pokemons: [{ id: 25 }] },
    { id: 'mid', name: 'Água', pokemons: [{ id: 6 }, { id: 25 }] },
    { id: 'old', name: 'time 2', pokemons: [] },
];
const figures = new Map(TEAMS.map((team) => [team.id, teamFigures(team, INDEX)]));
const ids = (list) => list.map((team) => team.id);

describe('teamFigures', () => {
    it('averages the base stat total and fills missing types from the index', () => {
        expect(figures.get('mid').avgBst).toBe(427); // (534 + 320) / 2
        expect(figures.get('mid').rating.score).toBeGreaterThan(0);
        expect(figures.get('old')).toEqual({ rating: { score: 0, grade: 'building' }, avgBst: null });
    });
});

describe('sortTeams', () => {
    it('keeps the newest first by default and never touches its input', () => {
        const before = ids(TEAMS);
        expect(ids(sortTeams(TEAMS))).toEqual(before);
        sortTeams(TEAMS, 'name');
        expect(ids(TEAMS)).toEqual(before);
    });

    it('orders by rating, base stats and name (numbers as numbers, accents aside)', () => {
        expect(ids(sortTeams(TEAMS, 'rating', { figures }))).toEqual(['mid', 'new', 'old']);
        expect(ids(sortTeams(TEAMS, 'stats', { figures }))).toEqual(['mid', 'new', 'old']);
        expect(ids(sortTeams(TEAMS, 'name', { language: 'pt' }))).toEqual(['mid', 'old', 'new']);
    });

    it('puts teams never ranked after the ranked ones', () => {
        expect(ids(sortTeams(TEAMS, 'manual', { ranking: { ids: ['old', 'deleted'] } }))).toEqual(['old', 'new', 'mid']);
        expect(ids(rankTeams(TEAMS))).toEqual(['new', 'mid', 'old']);
    });
});

describe('the ranking', () => {
    it('moves a team to any position, clamped, and forgets deleted teams', () => {
        const first = moveInRanking(TEAMS, { ids: ['deleted'] }, 'old', 0, 5);
        expect(first).toEqual({ ids: ['old', 'new', 'mid'], updatedAt: 5 });
        expect(moveInRanking(TEAMS, first, 'old', 99, 6).ids).toEqual(['new', 'mid', 'old']);
        expect(moveInRanking(TEAMS, first, 'nobody', 0, 7)).toEqual(first);
    });

    it('normalises junk and keeps the copy touched last', () => {
        expect(normalizeTeamRanking({ ids: ['a', 'a', 3, ''], updatedAt: 'x' })).toEqual({ ids: ['a'], updatedAt: null });
        expect(mergeTeamRankings({ ids: ['a'], updatedAt: 1 }, { ids: ['b'], updatedAt: 2 }).ids).toEqual(['b']);
        expect(mergeTeamRankings({ ids: ['a'], updatedAt: 3 }, null).ids).toEqual(['a']);
    });
});
