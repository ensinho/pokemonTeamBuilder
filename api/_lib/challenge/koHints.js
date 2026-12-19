import { createEstimator } from '../ai/estimate.js';
import { estimationClone, fogClone } from '../ai/fog.js';
import { knowledgeFrom } from '../ai/knowledge.js';
import { requestOf, snapshot } from './engine.js';

/**
 * KO hints on the easy days (2026-12-19, F2 · B3, Enzo's decision 5): under
 * each of the player's moves, how many hits it would take on the Pokémon in
 * front — "KO", "2 hits" or "3+". Monday to Thursday only (the `dp` and
 * `platinum` profiles), for every champion.
 *
 * Fair by construction — the mirror of the AI's invariant I5. The estimate
 * runs on a clone where the champion's Pokémon carries only what the player
 * has seen (`knowledgeFrom(p1Lines, {foeSide: 'p2'})` → `fogClone`): an
 * unrevealed item is gone, an unrevealed ability is the species' first, the
 * spread is the standard one, the HP is what the bar shows. So a hint never
 * gives away an Assault Vest or a bulky spread; it errs the way a player
 * reading the bar would.
 *
 * The middle of the damage roll decides (`(min + max) / 2`), with no crit and
 * accuracy left aside: a hint says how hard the move hits, not whether it hits.
 * A status move, an immunity or a move the sim can't price gets no hint.
 */
export const HINT_PROFILES = new Set(['dp', 'platinum']);

/** `'ko' | '2' | '3'`: hits to knock out, from the middle roll. */
export const tierOf = ({ min, max }, hp) => {
    const middle = (min + max) / 2;
    if (!(middle > 0) || !(hp > 0)) return null;
    const hits = Math.ceil(hp / middle);
    return hits <= 1 ? 'ko' : hits === 2 ? '2' : '3';
};

/**
 * @param {import('@pkmn/sim').Battle} battle the live battle, after the turn
 * @param {string[]} p1Lines the player's channel — what they have seen
 * @param {string} profileKey the day's profile (`dp`, `platinum`, `rematch`, `world`)
 * @returns {Record<string, 'ko'|'2'|'3'>|null} by move id, for the moves the player can pick now
 */
export const koHints = (battle, p1Lines, profileKey) => {
    if (!HINT_PROFILES.has(profileKey) || battle.ended) return null;
    const request = requestOf(battle, 'p1');
    const slot = request?.active?.[0];
    if (!slot || request.forceSwitch || request.wait) return null;
    try {
        const knowledge = knowledgeFrom(p1Lines, { foeSide: 'p2' });
        const fogged = fogClone(snapshot(battle), knowledge, { foeSide: 'p2' });
        const est = createEstimator(estimationClone(fogged.toJSON()));
        const me = est.battle.sides[0].active[0];
        const foe = est.battle.sides[1].active[0];
        if (!me || !foe || foe.fainted || foe.hp <= 0) return null;
        const hints = {};
        for (const move of slot.moves || []) {
            if (move.disabled || !move.id) continue;
            const damage = est.damage(me, foe, move.id);
            if (damage.status || damage.immune || damage.fallback) continue;
            const tier = tierOf(damage, foe.hp);
            if (tier) hints[move.id] = tier;
        }
        return Object.keys(hints).length ? hints : null;
    } catch {
        // A hint is never worth a turn: the battle goes on without one.
        return null;
    }
};
