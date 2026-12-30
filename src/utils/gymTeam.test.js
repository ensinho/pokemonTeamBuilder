import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

import { gymResolver, gymRivalTeam, gymRoster, gymTeamForImport, leaderKey } from './gymTeam';
import { buildTeamMembers } from './teamImport';

const INDEX = [
    { id: 74, name: 'geodude', types: ['rock', 'ground'] },
    { id: 95, name: 'onix', types: ['rock', 'ground'] },
    { id: 215, name: 'sneasel', types: ['dark', 'ice'] },
    { id: 10235, name: 'Hisuian Sneasel', apiName: 'sneasel-hisui', baseId: 215, isForm: true, types: ['fighting', 'poison'] },
];
const resolve = (name) => INDEX.find((entry) => entry.name.toLowerCase() === String(name).toLowerCase()) || null;

const BROCK = {
    name: 'Brock',
    team: [
        { name: 'Geodude', level: 12, moves: [{ name: 'defense-curl', type: 'normal' }, { name: 'tackle', type: 'normal' }] },
        { name: 'Onix', level: 14, item: 'Smooth Rock', ability: 'Rock Head', moves: [{ name: 'Stealth Rock', type: 'rock' }] },
    ],
};

describe('gymTeamForImport', () => {
    it('keeps the moves, item, ability and level the page shows', () => {
        const team = gymTeamForImport(BROCK, resolve, { gameLabel: 'Red / Blue' });
        expect(team.name).toBe('Brock · Red / Blue');
        expect(team.pokemons).toEqual([
            { id: 74, name: 'geodude', types: ['rock', 'ground'], customization: { moves: ['defense-curl', 'tackle'], level: 12 } },
            { id: 95, name: 'onix', types: ['rock', 'ground'], customization: { moves: ['stealth-rock'], item: 'smooth-rock', ability: 'rock-head', level: 14 } },
        ]);
    });

    it('skips a Pokémon the index does not know and reports an empty team as empty', () => {
        expect(gymTeamForImport({ name: 'X', team: [{ name: 'Missingno' }] }, resolve).pokemons).toEqual([]);
        expect(gymTeamForImport(null, resolve).pokemons).toEqual([]);
    });

    it('brings the fixed members plus as many of the pool as the leader picks', () => {
        const leader = { poolPick: 1, team: [{ name: 'Onix' }, { name: 'Geodude', pool: true }, { name: 'Sneasel', pool: true }] };
        expect(gymRoster(leader).map((mon) => mon.name)).toEqual(['Onix', 'Geodude']);
    });

    it('becomes builder members: own instance ids, the form\'s id, no Showdown name made of a label', async () => {
        const leader = { name: 'Y', team: [{ name: 'Hisuian Sneasel', level: 30, moves: ['Poison Jab'] }, { name: 'Geodude' }, { name: 'Geodude' }] };
        const detail = (id) => ({ id, abilities: [{ name: 'own-ability' }], moves: [{ name: 'poison-jab' }] });
        const { members, unresolved } = await buildTeamMembers(
            gymTeamForImport(leader, resolve),
            { pokemonIndex: INDEX, resolveDetail: detail },
            { mode: 'import', speciesClause: false },
        );
        expect(unresolved).toEqual([]);
        expect(members.map((m) => m.id)).toEqual([10235, 74, 74]);
        expect(members[0]).toMatchObject({ speciesId: 215, apiName: 'sneasel-hisui' });
        expect(members[0].showdownName).toBeUndefined();
        expect(members[0].customization).toMatchObject({ moves: ['poison-jab'], level: 30, ability: 'own-ability' });
        expect(new Set(members.map((m) => m.instanceId)).size).toBe(3);
    });
});

describe('gymRivalTeam', () => {
    it('lists everyone a random pool may bring, past six', () => {
        const team = Array.from({ length: 8 }, () => ({ name: 'Onix', pool: true }));
        const rival = gymRivalTeam({ order: 3, name: 'Z', poolPick: 2, team }, resolve);
        expect(rival).toMatchObject({ id: 'gym-3-z', name: 'Z' });
        expect(rival.pokemons).toHaveLength(8);
    });
});

describe('gym-leaders.json', () => {
    const read = (file) => JSON.parse(readFileSync(new URL(`../../public/data/${file}`, import.meta.url), 'utf8'));
    const { games } = read('gym-leaders.json');
    const find = gymResolver(read('pokemon-index.json').pokemons);

    it('resolves every Pokémon of Boundless Black 2, forms included', () => {
        const game = games.find((g) => g.key === 'boundless-black-2');
        expect(game.leaders).toHaveLength(26);
        const missing = game.leaders.flatMap((l) => l.team).filter((mon) => !find(mon.name)).map((mon) => mon.name);
        expect(missing).toEqual([]);
        expect(find('Hisuian Sneasel').types).toEqual(['fighting', 'poison']);
        expect(find('Alolan Raichu').types).toContain('psychic');
    });

    it('gives each leader of a game a key of its own (Sword and Shield share orders)', () => {
        for (const game of games) {
            const keys = game.leaders.map(leaderKey);
            expect(new Set(keys).size, game.key).toBe(keys.length);
        }
    });
});
