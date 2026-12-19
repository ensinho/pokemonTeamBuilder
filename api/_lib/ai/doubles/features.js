import { hpPctOf } from '../estimate.js';

/**
 * The doubles win model's inputs (F5, 2026-12-19) — the single source for the
 * self-play dataset, training and the post-battle curve, so the three can
 * never disagree (the M1 rule, `../features.js`).
 *
 * Always from the champion's side (p2), always with full information: the
 * doubles model only draws the chart the player sees after the battle (the
 * doubles AI decides with `../doubles/index.js`'s own search, not with it).
 *
 * Why not M1's six: M1 reads one Pokémon a side (`active[0]`), so in doubles it
 * would describe half of the field. These read both positions — the matchup is
 * the best hit each live Pokémon has into the other side's field, the speed
 * edge is every pair of actives, and the field adds what only matters with
 * four on the pitch (Tailwind, the screens).
 */

/** Append new features at the end, so an older model can still read the first ones. */
export const DOUBLES_FEATURE_VERSION = 'd1';

export const DOUBLES_WIN_FEATURES = [
    'aliveDiff',
    'hpSumDiff',
    'fieldHpDiff',
    'damageDiff',
    'speedDiff',
    'fieldDiff',
    'boostDiff',
    'statusDiff',
];

const live = (mon) => Boolean(mon) && !mon.fainted && mon.hp > 0;
const alive = (side) => side.pokemon.filter(live);
const boostSum = (mon) => Object.values(mon.boosts).reduce((sum, n) => sum + n, 0);

/** What a side gains from its field: Tailwind doubles its speed, a screen halves a category. */
const FIELD_CONDITIONS = ['tailwind', 'reflect', 'lightscreen', 'auroraveil'];
const fieldOf = (side) => FIELD_CONDITIONS.filter((id) => side.sideConditions?.[id]).length;

/** The best expected hit (% of max HP × accuracy) each of `attackers` has into any of `defenders`, summed. */
const pressure = (est, attackers, defenders) => attackers.reduce((sum, attacker) => (
    sum + Math.max(0, ...defenders.map((defender) => est.bestMoveAgainst(attacker, defender).exp))
), 0);

/**
 * @param {{battle: object, est: ReturnType<import('../estimate.js').createEstimator>}} input
 * @returns {number[]}
 */
export const doublesWinFeatures = ({ battle, est }) => {
    const [p1, p2] = battle.sides;
    const mine = p2.active.filter(live);
    const theirs = p1.active.filter(live);

    const hpOf = (mons) => mons.reduce((sum, mon) => sum + hpPctOf(mon) / 100, 0);

    let damageDiff = 0;
    let speedDiff = 0;
    if (mine.length && theirs.length) {
        damageDiff = (pressure(est, mine, theirs) - pressure(est, theirs, mine)) / 100;
        // Every pair of actives: +1 for each of hers that moves first, −1 for each that moves after.
        let pairs = 0;
        for (const me of mine) {
            for (const foe of theirs) {
                speedDiff += 2 * est.actsFirst(me, null, foe, null) - 1;
                pairs += 1;
            }
        }
        speedDiff /= pairs;
    }

    const statused = (mons) => mons.filter((mon) => mon.status).length;
    return [
        alive(p2).length - alive(p1).length,
        hpOf(alive(p2)) - hpOf(alive(p1)),
        hpOf(mine) - hpOf(theirs),
        damageDiff,
        speedDiff,
        fieldOf(p2) - fieldOf(p1),
        (mine.reduce((sum, mon) => sum + boostSum(mon), 0) - theirs.reduce((sum, mon) => sum + boostSum(mon), 0)) / 6,
        statused(alive(p1)) - statused(alive(p2)),
    ];
};

/**
 * The F4 stand-in the model has to beat: the champion's share of the HP left
 * on both teams. The trainer reports it next to the model, and the curve falls
 * back to it if the model is missing.
 */
export const championHpShare = (battle) => {
    const left = (side) => side.pokemon.reduce((sum, mon) => sum + (mon.fainted || !mon.maxhp ? 0 : mon.hp / mon.maxhp), 0);
    const [p1, p2] = battle.sides.map(left);
    return p1 + p2 > 0 ? p2 / (p1 + p2) : null;
};
