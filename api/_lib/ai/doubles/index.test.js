import { describe, it, expect, vi } from 'vitest';

import { CHAMPION_IDS, DOUBLES_FORMAT } from '../../challenge/constants.js';
import { dailyTeamFor } from '../../challenge/dailyTeam.js';
import { apply, createMatch, outcome, owes, requestOf, snapshot } from '../../challenge/engine.js';
import { aceFor, championTeamTextFor, difficultyFor } from '../../challenge/rotation.js';
import { decide } from '../index.js';
import { decideDoubles, isDoublesRequest } from './index.js';

vi.setConfig({ testTimeout: 120_000 });

/**
 * The doubles AI's one hard promise (I6, as in singles): every choice it makes
 * is legal, so the endpoint never falls back to the sim's `default` for her.
 * Fuzzed across a week of days (every difficulty profile) and every champion,
 * against a stand-in player that answers with real two-action choices.
 */

const FOE_TARGETED = new Set(['normal', 'any', 'adjacentFoe']);

/** The stand-in player: a move per slot, a target when the move takes one. */
const playerChoice = (battle, request, salt) => {
    if (request.wait) return null;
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
    const foes = battle.sides[1].active.map((mon, i) => (mon && !mon.fainted ? i + 1 : null)).filter(Boolean);
    return request.active.map((slot, i) => {
        if (request.side.pokemon[i].condition.endsWith(' fnt')) return 'pass';
        const usable = slot.moves.map((m, k) => ({ m, k })).filter(({ m }) => !m.disabled && (m.pp === undefined || m.pp > 0));
        const { m, k } = usable[(salt + i) % Math.max(1, usable.length)] || { m: slot.moves[0], k: 0 };
        if (FOE_TARGETED.has(m.target)) return `move ${k + 1} ${foes[(salt + i) % Math.max(1, foes.length)] || 1}`;
        if (m.target === 'adjacentAlly') return `move ${k + 1} -${i === 0 ? 2 : 1}`;
        if (m.target === 'adjacentAllyOrSelf') return `move ${k + 1} -${i + 1}`;
        return `move ${k + 1}`;
    }).join(', ');
};

const playOut = (dayKey, championId) => {
    const seed = [dayKey.length, championId.length, 7, 11];
    const teams = { p1: dailyTeamFor(dayKey, championId, 'doubles').showdownText, p2: championTeamTextFor(dayKey, championId) };
    const match = createMatch({ seed, teams, names: { p1: 'Trainer', p2: 'Champion' }, format: DOUBLES_FORMAT });
    const profileKey = difficultyFor(dayKey);
    const aceSpecies = aceFor(dayKey, championId);
    const refused = [];
    let decisions = 0;
    for (let step = 0; step < 300 && !match.battle.ended; step += 1) {
        // As the endpoint does: her choice comes from the battle before the player's.
        const request = owes(match.battle, 'p2') ? requestOf(match.battle, 'p2') : null;
        const ai = request ? decide({
            snapshot: snapshot(match.battle), request, p2Lines: match.lines.p2, seed, turn: String(step), profileKey, championId, aceSpecies,
        }) : null;
        if (owes(match.battle, 'p1')) {
            const choice = playerChoice(match.battle, requestOf(match.battle, 'p1'), step);
            if (!apply(match, 'p1', choice).ok) apply(match, 'p1', 'default');
        }
        if (ai) {
            decisions += 1;
            const result = apply(match, 'p2', ai.choice);
            if (!result.ok) {
                refused.push({ choice: ai.choice, error: result.error });
                apply(match, 'p2', 'default');
            }
        }
    }
    return { refused, decisions, out: outcome(match.battle) };
};

describe('the doubles AI', () => {
    it('is the one decide() hands a doubles request to', () => {
        expect(isDoublesRequest({ active: [{}, {}] })).toBe(true);
        expect(isDoublesRequest({ forceSwitch: [true, false] })).toBe(true);
        expect(isDoublesRequest({ active: [{}] })).toBe(false);
        expect(isDoublesRequest({ forceSwitch: [true] })).toBe(false);
        expect(isDoublesRequest(null)).toBe(false);
    });

    // Mon 12-14 → Sun 12-20: every difficulty, and Sunday's Mega Metagross.
    const days = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'];
    for (const championId of CHAMPION_IDS) {
        it(`never makes an illegal choice for ${championId}, a whole week of battles to the end`, () => {
            for (const dayKey of days) {
                const { refused, decisions, out } = playOut(dayKey, championId);
                expect(refused, `${championId} ${dayKey}`).toEqual([]);
                expect(decisions).toBeGreaterThan(3);
                expect(out.ended, `${championId} ${dayKey} ended`).toBe(true);
            }
        });
    }

    it('keeps a trace of the pairs it weighed, and decides on a snapshot without touching the battle', () => {
        const dayKey = '2026-12-20';
        const teams = { p1: dailyTeamFor(dayKey, 'steven', 'doubles').showdownText, p2: championTeamTextFor(dayKey, 'steven') };
        const match = createMatch({ seed: [1, 2, 3, 4], teams, names: { p1: 'Trainer', p2: 'Steven' }, format: DOUBLES_FORMAT });
        const before = match.lines.p1.length;
        const decision = decideDoubles({
            snapshot: snapshot(match.battle), request: requestOf(match.battle, 'p2'), p2Lines: match.lines.p2, seed: [1, 2, 3, 4],
            turn: '0', profileKey: difficultyFor(dayKey), championId: 'steven', aceSpecies: aceFor(dayKey, 'steven'),
        });
        expect(decision.choice).toMatch(/^(move [1-4]( -?[12])?( mega)?|switch [1-6]|pass)(, (move [1-4]( -?[12])?( mega)?|switch [1-6]|pass))?$/);
        expect(decision.trace.candidates.length).toBeGreaterThan(0);
        expect(match.lines.p1.length).toBe(before);
        expect(match.battle.turn).toBe(1);
    });
});
