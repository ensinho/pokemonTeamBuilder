import { describe, it, expect } from 'vitest';

import {
    boardAfterSwitch, challengePhase, championRoster, myRoster, railTeams, rankingCard, rankingStart, ranksOf, sideHp, timeUntil,
} from './challengeView';

const request = (pokemon) => `|request|${JSON.stringify({ active: [{ moves: [] }], side: { name: 'Enzo', id: 'p1', pokemon } })}`;

describe('myRoster', () => {
    it('reads the six from the latest request, with HP and faints', () => {
        const lines = [
            request([{ details: 'Pelipper, L50, M', condition: '100/100', active: true }]),
            request([
                { details: 'Pelipper, L50, M', condition: '0 fnt', active: false },
                { details: 'Kingdra, L50, F', condition: '75/150 par', active: true },
            ]),
        ];
        expect(myRoster(lines)).toEqual([
            { species: 'Pelipper', active: false, fainted: true, hpPct: 0 },
            { species: 'Kingdra', active: true, fainted: false, hpPct: 50 },
        ]);
        expect(myRoster([])).toEqual([]);
    });
});

describe('championRoster', () => {
    const lineup = [
        { species: 'Spiritomb', dexNum: 442 },
        { wildcard: true },
        { species: 'Milotic', dexNum: 350 },
        { species: 'Garchomp', dexNum: 445 },
    ];

    it('keeps the wildcard hidden until it comes out', () => {
        const roster = championRoster(['|switch|p2a: Spiritomb|Spiritomb, L50, F|100/100'], lineup);
        expect(roster.map((m) => [m.species, m.revealed])).toEqual([
            ['Spiritomb', true], [null, false], ['Milotic', false], ['Garchomp', false],
        ]);
    });

    it('fills the wildcard slot with the species that was not in the lineup, and marks faints', () => {
        const lines = [
            '|switch|p2a: Spiritomb|Spiritomb, L50, F|100/100',
            '|faint|p2a: Spiritomb',
            '|switch|p2a: Pawmot|Pawmot, L50, M|100/100',
        ];
        const roster = championRoster(lines, lineup);
        expect(roster[0]).toMatchObject({ species: 'Spiritomb', revealed: true, fainted: true });
        expect(roster[1]).toMatchObject({ species: 'Pawmot', wildcard: true, revealed: true, fainted: false });
    });
});

describe('timeUntil', () => {
    it('counts down to the next team and never goes negative', () => {
        expect(timeUntil(3 * 3_600_000 + 5 * 60_000 + 30_000, 0)).toEqual({ hours: 3, minutes: 5 });
        expect(timeUntil(0, 10)).toEqual({ hours: 0, minutes: 0 });
    });
});

describe('challengePhase', () => {
    const base = { status: 'ready', hasLoaded: true, isAnonymous: false, run: null, pickingPractice: false };
    it('routes each state to its screen', () => {
        expect(challengePhase({ ...base, hasLoaded: false, status: 'loading' })).toBe('loading');
        expect(challengePhase({ ...base, hasLoaded: false, status: 'error' })).toBe('error');
        expect(challengePhase({ ...base, isAnonymous: true })).toBe('guest');
        expect(challengePhase(base)).toBe('pick');
        expect(challengePhase({ ...base, run: { status: 'active' } })).toBe('battle');
        expect(challengePhase({ ...base, run: { status: 'won' } })).toBe('result');
        expect(challengePhase({ ...base, run: { status: 'lost' }, pickingPractice: true })).toBe('pick');
    });
});

describe('sideHp', () => {
    it('follows one side through switches, damage, heals and faints, nicknames resolved', () => {
        const lines = [
            '|switch|p1a: Bolt|Jolteon, L50, M|160/160',
            '|switch|p2a: Spiritomb|Spiritomb, L50, F|100/100',
            '|-damage|p1a: Bolt|80/160',
            '|-damage|p2a: Spiritomb|35/100',
            '|-heal|p1a: Bolt|120/160|[from] item: Sitrus Berry',
            '|switch|p1a: Kingdra|Kingdra, L50, F|150/150',
            '|-damage|p1a: Kingdra|0 fnt',
            '|faint|p1a: Kingdra',
        ];
        expect([...sideHp(lines, 'p1')]).toEqual([['Jolteon', 75], ['Kingdra', 0]]);
        expect([...sideHp(lines, 'p2')]).toEqual([['Spiritomb', 35]]);
        expect(sideHp([], 'p1').size).toBe(0);
    });
});

describe('railTeams', () => {
    it('keeps the order from the request but only the HP the playback has shown', () => {
        const lines = [
            request([
                { details: 'Jolteon, L50, M', condition: '0 fnt', active: false },
                { details: 'Kingdra, L50, F', condition: '150/150', active: true },
            ]),
            '|switch|p1a: Jolteon|Jolteon, L50, M|160/160',
            '|switch|p2a: Spiritomb|Spiritomb, L50, F|100/100',
            '|-damage|p2a: Spiritomb|40/100',
            '|-damage|p1a: Jolteon|0 fnt',
            '|faint|p1a: Jolteon',
        ];
        const shown = lines.slice(0, 4); // Spiritomb hit, Jolteon not yet
        const { mine, foe } = railTeams(lines, [{ species: 'Spiritomb' }, { wildcard: true }], shown);
        expect(mine).toEqual([
            { species: 'Jolteon', hpPct: 100, fainted: false },
            { species: 'Kingdra', hpPct: 100, fainted: false },
        ]);
        expect(foe.map((m) => [m.species, m.revealed, m.hpPct])).toEqual([['Spiritomb', true, 40], [null, false, 100]]);
        expect(railTeams(lines, [], lines).mine[0]).toEqual({ species: 'Jolteon', hpPct: 0, fainted: true });
    });

    it("follows Steven's Mega of the day through its Mega Evolution", () => {
        const lineup = [{ species: 'Skarmory' }, { species: 'Aerodactyl', mega: 'Aerodactyl-Mega' }];
        const lines = [
            '|switch|p2a: Aerodactyl|Aerodactyl, L50, M|100/100',
            '|detailschange|p2a: Aerodactyl|Aerodactyl-Mega, L50, M',
            '|-damage|p2a: Aerodactyl|35/100',
        ];
        const before = railTeams([], lineup, []).foe[1];
        // Announced before the battle, so never a "???", but not out yet: no HP of its own.
        expect(before).toMatchObject({ species: 'Aerodactyl', mega: 'Aerodactyl-Mega', revealed: false, hpPct: 100 });
        // After the Mega Evolution its HP lives under the Mega's name.
        expect(railTeams([], lineup, lines).foe[1]).toMatchObject({ revealed: true, hpPct: 35, fainted: false });
    });
});

describe('rankingStart', () => {
    const IDS = ['cynthia', 'blue'];
    const ranks = (daily, free) => ({ boards: { daily: Array(daily).fill({ name: 'x' }), free: Array(free).fill({ name: 'x' }) } });

    it("opens on the room's champion and board when anyone is there", () => {
        expect(rankingStart({ cynthia: ranks(2, 0), blue: ranks(5, 5) }, IDS, 'cynthia', 'daily')).toEqual({ championId: 'cynthia', board: 'daily', gameType: 'singles' });
    });

    it("tries the room champion's other board before another champion", () => {
        expect(rankingStart({ cynthia: ranks(0, 1), blue: ranks(5, 0) }, IDS, 'cynthia', 'daily')).toEqual({ championId: 'cynthia', board: 'free', gameType: 'singles' });
    });

    it('falls back to the other champion when the room one is empty', () => {
        expect(rankingStart({ cynthia: ranks(0, 0), blue: ranks(3, 0) }, IDS, 'cynthia', 'daily')).toEqual({ championId: 'blue', board: 'daily', gameType: 'singles' });
        expect(rankingStart({ cynthia: ranks(4, 0), blue: ranks(0, 0) }, IDS, 'blue', 'daily')).toEqual({ championId: 'cynthia', board: 'daily', gameType: 'singles' });
        expect(rankingStart({ cynthia: ranks(0, 0), blue: ranks(0, 2) }, IDS, 'cynthia', 'daily')).toEqual({ championId: 'blue', board: 'free', gameType: 'singles' });
    });

    it('keeps the room and board when nobody played, or nothing has answered', () => {
        expect(rankingStart({ cynthia: ranks(0, 0), blue: null }, IDS, 'blue', 'free')).toEqual({ championId: 'blue', board: 'free', gameType: 'singles' });
        expect(rankingStart(null, IDS, 'cynthia')).toEqual({ championId: 'cynthia', board: 'daily', gameType: 'singles' });
    });
});

describe('rankingStart in doubles (F4)', () => {
    const IDS = ['cynthia', 'blue'];
    const board = (n) => Array(n).fill({ name: 'x' });
    it("opens on the game type on screen, then the room champion's other game type, before another champion", () => {
        const all = { cynthia: { boards: { daily: [], free: [] }, doubles: { boards: { daily: board(2), free: [] } } }, blue: { boards: { daily: board(5), free: [] } } };
        expect(rankingStart(all, IDS, 'cynthia', 'daily', 'doubles')).toEqual({ championId: 'cynthia', board: 'daily', gameType: 'doubles' });
        expect(rankingStart(all, IDS, 'cynthia', 'daily', 'singles')).toEqual({ championId: 'cynthia', board: 'daily', gameType: 'doubles' });
        expect(rankingStart({}, IDS, 'blue', 'free', 'doubles')).toEqual({ championId: 'blue', board: 'free', gameType: 'doubles' });
    });

    it('reads a champion\'s doubles beside their singles', () => {
        const all = { steven: { boards: { daily: board(1) }, doubles: { boards: { daily: board(3) } } } };
        expect(ranksOf(all, 'steven').boards.daily).toHaveLength(1);
        expect(ranksOf(all, 'steven', 'doubles').boards.daily).toHaveLength(3);
        expect(ranksOf(all, 'blue', 'doubles')).toBe(null);
        expect(ranksOf(null, 'blue')).toBe(null);
    });
});

describe('rankingCard', () => {
    it('is one row per game type, one cell per board and the week, each with what you did there', () => {
        const all = {
            cynthia: {
                boards: { daily: [{ name: 'a' }], free: [] }, mine: { daily: 4, free: null }, played: { daily: 12, free: 3 },
                week: { list: [{ name: 'a' }], mine: 7 },
                doubles: { boards: { daily: [], free: [] }, mine: { daily: null, free: null }, played: { daily: 2, free: 0 }, week: null },
            },
        };
        const officials = {
            singles: { daily: { status: 'won' }, free: { status: 'expired' } },
            doubles: { daily: { status: 'active' }, free: null },
        };
        const [singles, doubles] = rankingCard(all, 'cynthia', officials);
        expect(singles.gameType).toBe('singles');
        expect(singles.cells.map((c) => [c.board, c.status, c.place, c.played, c.hasRows])).toEqual([
            ['daily', 'won', 4, 12, true],
            ['free', 'lost', null, 3, false],
            ['week', 'won', 7, null, true],
        ]);
        expect(doubles.cells.map((c) => [c.board, c.status, c.place, c.played])).toEqual([
            ['daily', 'active', null, 2],
            ['free', 'open', null, 0],
            ['week', 'open', null, null],
        ]);
    });

    it('says nothing of your officials for a champion other than the room\'s', () => {
        const [singles] = rankingCard({ blue: { boards: {}, mine: {}, played: {} } }, 'blue', null);
        expect(singles.cells.every((c) => c.status === 'open')).toBe(true);
        expect(rankingCard(null, 'blue')).toHaveLength(2);
    });
});

describe('boardAfterSwitch', () => {
    const all = { blue: { boards: { daily: [], free: [{ name: 'x' }] } } };
    it('keeps the board if it has players, else moves to one that does', () => {
        expect(boardAfterSwitch(all, 'blue', 'free')).toBe('free');
        expect(boardAfterSwitch(all, 'blue', 'daily')).toBe('free');
        expect(boardAfterSwitch(all, 'cynthia', 'daily')).toBe('daily');
    });

    it('keeps the week when the other champion has one, and reads the game type on screen', () => {
        const both = { blue: { boards: { daily: [{ name: 'x' }] }, week: { list: [] }, doubles: { boards: { free: [{ name: 'y' }] } } } };
        expect(boardAfterSwitch(both, 'blue', 'week')).toBe('week');
        expect(boardAfterSwitch(both, 'blue', 'week', 'doubles')).toBe('daily');
        expect(boardAfterSwitch(both, 'blue', 'daily', 'doubles')).toBe('free');
    });
});
