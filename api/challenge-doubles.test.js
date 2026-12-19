import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { createFakeFirestore } from './_lib/testing/fakeFirestore.js';

vi.setConfig({ testTimeout: 60_000 });

/**
 * The Champion Challenge in doubles (F4), end to end through the HTTP handler
 * against an in-memory Firestore — the sibling of `challenge.test.js`. What it
 * guards: a doubles run is its own official (its own id, format, team and
 * boards), one battle at a time still holds across the two game types, each
 * run only takes its own grammar, and the doubles AI is never refused.
 */

const fake = createFakeFirestore();

vi.mock('node:crypto', async () => {
    const actual = await vi.importActual('node:crypto');
    return { ...actual, randomInt: (max) => 4242 % max };
});

vi.mock('./_lib/serverAuth.js', async () => {
    const actual = await vi.importActual('./_lib/serverAuth.js');
    return {
        ...actual,
        verifyCaller: async (req) => {
            if (!req.headers['x-test-uid']) throw new actual.HttpError(401, 'Missing Firebase ID token.');
            return { uid: req.headers['x-test-uid'], email: null, isAnonymous: req.headers['x-test-anon'] === '1' };
        },
        getAdminFirestore: () => fake.db,
        getAppId: () => 'testApp',
    };
});

const { default: handler } = await import('./challenge.js');
const { replay } = await import('./_lib/challenge/engine.js');
const { DOUBLES_FORMAT, FORMAT } = await import('./_lib/challenge/constants.js');
const { dailyTeamFor } = await import('./_lib/challenge/dailyTeam.js');
const { DOUBLES_AI_VERSION } = await import('./_lib/ai/doubles/index.js');

const UID = 'uid-enzo';
const BASE = 'artifacts/testApp';
// A Wednesday at noon in Brasília (platinum: an easy day, KO hints on in singles).
const NOON = Date.parse('2026-10-14T12:00:00-03:00');
const DAY = '2026-10-14';

const call = async (body, { uid = UID, anonymous = false } = {}) => {
    const res = {
        statusCode: 200,
        body: null,
        setHeader() {},
        status(code) { this.statusCode = code; return this; },
        json(payload) { this.body = payload; return this; },
        end() { return this; },
    };
    const headers = { origin: 'https://pokemonbuilder.app', ...(uid ? { 'x-test-uid': uid } : {}), ...(anonymous ? { 'x-test-anon': '1' } : {}) };
    await handler({ method: 'POST', headers, body, query: {}, url: '/api/challenge' }, res);
    return res;
};

const runDoc = (runId) => fake.store.get(`${BASE}/challengeRuns/${runId}`);
const secretDoc = (runId) => fake.store.get(`${BASE}/challengeRuns/${runId}/secret/state`);
const roundLines = (runId) => fake.childIds(`${BASE}/challengeRuns/${runId}/rounds`)
    .flatMap((id) => fake.store.get(`${BASE}/challengeRuns/${runId}/rounds/${id}`).lines);
const lastRequest = (runId) => {
    const requests = roundLines(runId).filter((line) => line.startsWith('|request|'));
    return JSON.parse(requests[requests.length - 1].slice('|request|'.length));
};

const FOE_TARGETED = new Set(['normal', 'any', 'adjacentFoe']);

/**
 * A two-action answer to the player's latest doubles request, as the client's
 * turn builder would send it: a target for every move that takes one, `pass`
 * for an empty slot, distinct Pokémon for a double replacement.
 */
const doublesChoice = (runId, salt = 0) => {
    const request = lastRequest(runId);
    const secret = secretDoc(runId);
    const { battle } = replay({ format: secret.format, seed: secret.seed, teams: secret.teams, names: secret.names, choices: secret.choices });
    const foes = battle.sides[1].active.map((mon, i) => (mon && !mon.fainted ? i + 1 : null)).filter(Boolean);
    if (request.forceSwitch) {
        const taken = new Set();
        return request.forceSwitch.map((must) => {
            if (!must) return 'pass';
            const index = request.side.pokemon.findIndex((mon, i) => !mon.active && !mon.condition.endsWith(' fnt') && !taken.has(i));
            if (index < 0) return 'pass';
            taken.add(index);
            return `switch ${index + 1}`;
        }).join(', ');
    }
    return request.active.map((slot, i) => {
        if (request.side.pokemon[i].condition.endsWith(' fnt')) return 'pass';
        const usable = slot.moves.map((m, k) => ({ m, k })).filter(({ m }) => !m.disabled && (m.pp === undefined || m.pp > 0));
        const { m, k } = usable[(salt + i) % usable.length] || { m: slot.moves[0], k: 0 };
        if (FOE_TARGETED.has(m.target)) return `move ${k + 1} ${foes[(salt + i) % Math.max(1, foes.length)] || 1}`;
        if (m.target === 'adjacentAlly') return `move ${k + 1} -${i === 0 ? 2 : 1}`;
        if (m.target === 'adjacentAllyOrSelf') return `move ${k + 1} -${i + 1}`;
        return `move ${k + 1}`;
    }).join(', ');
};

const playToEnd = async (runId) => {
    let refusedByTheSim = 0;
    for (let step = 0; step < 400; step += 1) {
        const run = runDoc(runId);
        if (run.status !== 'active') return { run, refusedByTheSim };
        let res = await call({ action: 'choose', runId, turn: run.turn, choice: doublesChoice(runId, step) });
        if (res.statusCode === 400 && res.body.simError) {
            // An edge the stand-in player does not model (a Commander, a locked move):
            // the sim's own default is always legal.
            refusedByTheSim += 1;
            res = await call({ action: 'choose', runId, turn: run.turn, choice: 'default' });
        }
        expect(res.statusCode, JSON.stringify(res.body)).toBe(200);
    }
    throw new Error('battle did not end');
};

beforeEach(() => {
    fake.store.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOON);
});
afterEach(() => vi.useRealTimers());

describe('the Champion Challenge in doubles', () => {
    it('plays a whole doubles official on its own id, format, team and boards', async () => {
        const start = await call({ action: 'start', gameType: 'doubles', team: { source: 'daily' }, trainerName: 'Enzo' });
        expect(start.statusCode, JSON.stringify(start.body)).toBe(200);
        const { runId } = start.body;
        expect(runId).toBe(`${UID}_${DAY}_d`);
        expect(start.body.gameType).toBe('doubles');
        // KO hints read one Pokémon a side: none in doubles, even on an easy day.
        expect(start.body.hints).toBeUndefined();

        const run = runDoc(runId);
        expect(run).toMatchObject({ gameType: 'doubles', board: 'daily', aiVersion: DOUBLES_AI_VERSION });
        expect(run).not.toHaveProperty('hints');
        const secret = secretDoc(runId);
        expect(secret.format).toBe(DOUBLES_FORMAT);
        expect(secret.teams.p1).toBe(dailyTeamFor(DAY, 'cynthia', 'doubles').showdownText);
        expect(secret.teams.p1).not.toBe(dailyTeamFor(DAY, 'cynthia').showdownText);
        expect(lastRequest(runId).active).toHaveLength(2);

        const { run: finished, refusedByTheSim } = await playToEnd(runId);
        expect(['won', 'lost']).toContain(finished.status);
        expect(refusedByTheSim).toBeLessThan(5);
        expect(roundLines(runId).join('\n')).toMatch(/\|win\|/);
        // The curve in doubles is the doubles win model's (F5; M1 reads one Pokémon a side).
        // The opening's HP share is exactly 0.5: a point off it is the model, not the fallback.
        const curve = finished.winChanceCurve;
        expect(curve.length).toBeGreaterThan(2);
        expect(curve.every((p) => p >= 0 && p <= 1)).toBe(true);
        expect(curve[0]).not.toBe(0.5);
        expect(curve[0]).toBeGreaterThan(0.05);
        expect(curve[0]).toBeLessThan(0.95);
        // It ends on the winner's side.
        if (finished.status === 'won') expect(curve[curve.length - 1]).toBeGreaterThan(0.5);
        else expect(curve[curve.length - 1]).toBeLessThan(0.5);
        // Her answers were legal every time: nothing fell back to the sim's default.
        expect(secretDoc(runId).aiTrace.filter((trace) => trace?.refused)).toEqual([]);

        // Its own boards; the singles ones are untouched, and no training row (singles features).
        const ranks = fake.store.get(`${BASE}/public/data/challengeRanks/${DAY}_doubles`);
        expect(ranks.played.daily).toBe(1);
        expect(fake.store.get(`${BASE}/public/data/challengeRanks/${DAY}`)).toBeUndefined();
        expect(fake.childIds(`${BASE}/aiTraining`)).toEqual([]);
        expect(fake.store.get(`${BASE}/challengeStats/${UID}`).played).toBe(1);

        const state = await call({ action: 'state', gameType: 'doubles' });
        expect(state.body.gameType).toBe('doubles');
        expect(state.body.run).toMatchObject({ runId, gameType: 'doubles', status: finished.status });
        expect(state.body.officials.daily).toMatchObject({ runId, status: finished.status });
        expect(state.body.officialsByGameType.singles).toEqual({ daily: null, free: null });
        expect(state.body.day.doublesTeam.members).toHaveLength(6);
        expect(state.body.ranksByChampion.cynthia.doubles.played.daily).toBe(1);
        expect(state.body.ranksByChampion.cynthia.boards).toEqual({});
        expect(state.body.champions.find((c) => c.id === 'cynthia').played).toBe(true);

        // The singles official of the day is still there to play.
        const singles = await call({ action: 'start', team: { source: 'daily' } });
        expect(singles.statusCode).toBe(200);
        expect(singles.body.runId).toBe(`${UID}_${DAY}`);
        expect(secretDoc(singles.body.runId).format).toBe(FORMAT);
        expect(singles.body.hints).toBeTruthy();
    }, 180_000);

    it('keeps one battle at a time across the two game types, and shows the one in progress', async () => {
        const singles = await call({ action: 'start', team: { source: 'daily' } });
        expect(singles.statusCode).toBe(200);
        const doubles = await call({ action: 'start', gameType: 'doubles', team: { source: 'daily' } });
        expect(doubles.statusCode).toBe(409);
        expect(doubles.body).toMatchObject({ error: 'officialAlreadyPlayed', runId: singles.body.runId, status: 'active' });

        // Asked for doubles, the screen still gets the battle in progress.
        const state = await call({ action: 'state', gameType: 'doubles' });
        expect(state.body.gameType).toBe('singles');
        expect(state.body.run).toMatchObject({ runId: singles.body.runId, gameType: 'singles', status: 'active' });
        expect(state.body.officialsByGameType.doubles).toEqual({ daily: null, free: null });

        await call({ action: 'forfeit', runId: singles.body.runId });
        const after = await call({ action: 'state', gameType: 'doubles' });
        expect(after.body.gameType).toBe('doubles');
        expect(after.body.run).toBe(null);
        expect((await call({ action: 'start', gameType: 'doubles', team: { source: 'daily' } })).statusCode).toBe(200);
    });

    it('takes each run only in its own grammar, and never a second command', async () => {
        const { body: started } = await call({ action: 'start', gameType: 'doubles', team: { source: 'daily' } });
        const choose = (choice) => call({ action: 'choose', runId: started.runId, turn: 0, choice });

        // One action for two Pokémon reaches the sim, which refuses it — nothing is kept.
        const half = await choose('move 1');
        expect(half.statusCode).toBe(400);
        expect(half.body.simError).toBeTruthy();
        for (const bad of ['move 1 1, move 1 2\n>forcewin p1', 'move 1 3, move 1', 'team 123456', 'move 1 1, move 1 2, move 1 1']) {
            const res = await choose(bad);
            expect(res.statusCode, bad).toBe(400);
            expect(res.body.detail, bad).toBe('format');
        }
        expect(secretDoc(started.runId).choices).toEqual([]);
        await call({ action: 'forfeit', runId: started.runId });

        // A singles run never takes a doubles answer.
        const { body: singles } = await call({ action: 'start', team: { source: 'daily' } });
        const two = await call({ action: 'choose', runId: singles.runId, turn: 0, choice: 'move 1 1, move 2 2' });
        expect(two.statusCode).toBe(400);
        expect(two.body.detail).toBe('format');
    });

    it('ranks a doubles podium run for "Como venceu" on its own board only', async () => {
        const entry = { uid: 'other', name: 'Other', score: 1500, turns: 12, remaining: 3, at: '2026-10-14T12:00:00Z', profile: { displayName: 'Other' } };
        fake.store.set(`${BASE}/public/data/challengeRanks/${DAY}_doubles`, {
            dayKey: DAY, boards: { daily: [entry], free: [] }, players: ['other'], played: { daily: 1, free: 0 }, wins: { daily: 1, free: 0 },
        });
        fake.store.set(`${BASE}/challengeRuns/other_${DAY}_d`, { uid: 'other', winChanceCurve: [0.5, 0.7, 1], winChanceMarks: [] });

        const doubles = await call({ action: 'report', gameType: 'doubles', board: 'daily', uid: 'other', dayKey: DAY });
        expect(doubles.statusCode).toBe(200);
        expect(doubles.body.curve).toEqual([0.5, 0.7, 1]);
        const singles = await call({ action: 'report', board: 'daily', uid: 'other', dayKey: DAY });
        expect(singles.statusCode).toBe(404);
    });
});
