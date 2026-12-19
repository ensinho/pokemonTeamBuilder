import { isAce } from '../ace.js';
import { createEstimator, hpPctOf } from '../estimate.js';
import { estimationClone, fogClone } from '../fog.js';
import { knowledgeFrom } from '../knowledge.js';
import { pick } from '../policy.js';
import { personalityFor } from '../personality/cynthia.js';
import { profileFor } from '../profiles.js';
import { rngFor } from '../rng.js';
import { speciesFromDetails } from '../options.js';

/**
 * The champions' AI in a double battle (2026-12-19, F4) — two Pokémon a side,
 * one line for both (`move 1 2, switch 4`).
 *
 * The singles AI's invariants hold unchanged: it decides on the snapshot taken
 * before the player's choice (I1), its dice come from the battle seed (I2/I3),
 * its options come only from the sim's request (I6), it reads only her own
 * channel of the log through the same fog (I5), and what it chose is stored,
 * never recomputed (I4).
 *
 * ## How it decides
 *
 * 1. **Each position alone.** Every legal action of each position — a move at
 *    each target it can take, a switch, `pass` — scored with the estimator the
 *    singles AI uses (`estimate.js`) on the fogged clone: expected damage and
 *    the chance to knock out, a spread move at ×0.75 when it hits two, a move
 *    that hits the partner charged for it, and a short list of the doubles
 *    staples read for what they do (Protect under fire, Fake Out on the first
 *    turn out, Helping Hand behind a partner's hit, Follow Me, Tailwind, Trick
 *    Room, screens).
 * 2. **The pairs.** Every combination of the two positions (≤ ~20 × 20), with
 *    what only a pair has: focus fire that knocks out what neither would alone,
 *    damage wasted on a foe the other already knocks out, two Protects, two
 *    switches to the same Pokémon (illegal — dropped).
 * 3. **The day's profile** picks among the best pairs (`policy.js` `pick`,
 *    with doubles' own temperature and top-N, `DOUBLES_PROFILES` — Monday
 *    still makes mistakes and Sunday doesn't), and the pick is checked against the sim on a clone of the
 *    real battle: a pair the sim refuses is never sent (the next best is).
 *
 * No lookahead: a doubles turn has hundreds of joint outcomes, and the day's
 * difficulty is set by the profile's temperature and the arena
 * (`npm run ai:arena -- --doubles`).
 */

export const DOUBLES_AI_VERSION = 'd1.0.0';

const SPREAD = 0.75;
const KO_BONUS = 38;
const SWITCH_COST = 14;
const PARTNER_HIT = 1.3;

const live = (mon) => Boolean(mon) && !mon.fainted && mon.hp > 0;

/**
 * How sharply she picks among the best pairs, per day (`policy.js` `pick`:
 * softmax temperature over the top N). Doubles has its own table: a pair's
 * score is two actions summed, and there is no lookahead to sharpen the
 * rematch, so the singles knobs made Thursday weaker than Wednesday. Targets
 * a step below singles' (the plan's C2: "melhor fácil do que injusto"): vs
 * the greedy robot dp 30–45%, platinum 40–55%, rematch 50–65%, world ≥ 60%.
 *
 * Measured 2026-12-19 with `npm run ai:arena -- --doubles --champion <id>`,
 * 100 games a cell against the greedy robot (vs random: 85–100%; zero illegal
 * choices, zero unfinished):
 *
 *   |          | dp    | platinum | rematch | world |
 *   | Cynthia  | 37.0% | 49.0%    | 48.0%   | 77.0% |
 *   | Blue     | 29.0% | 49.0%    | 59.0%   | 71.0% |
 *   | Steven   | 37.0% | 48.0%    | 51.0%   | 55.0% |
 *
 * Blue's Monday is his Red & Blue sets (as in singles); no temperature moved
 * it (T 6, 3 and 1.5 all ≈ 29%). Steven's steel line is the weakest in
 * doubles: he picks the best pair outright from Thursday on and still sits a
 * step under the world target — the doubles model (M2, F5) is the lever.
 */
export const DOUBLES_PROFILES = {
    dp: { T: 6, topN: 3 },
    platinum: { T: 6, topN: 3 },
    rematch: { T: 1.5, topN: 2 },
    world: { T: 1.5, topN: 2 },
};

/** A champion's own edge in doubles, over the table above (their rosters differ in strength). */
export const DOUBLES_CHAMPION_PROFILES = {
    steven: { platinum: { T: 1.5, topN: 2 }, rematch: { T: 0.5, topN: 1 }, world: { T: 0.5, topN: 1 } },
};

/** The day's profile for a double battle: the singles one, with the doubles knobs over it. */
export const doublesProfileFor = (key, championId = null) => ({
    ...profileFor(key, championId),
    ...DOUBLES_PROFILES[key],
    ...(championId ? DOUBLES_CHAMPION_PROFILES[championId]?.[key] : null),
    key,
});

/** p2's target numbers: `1`/`2` the player's a/b, `-1`/`-2` her own a/b. */
const foeLoc = (index) => index + 1;
const allyLoc = (index) => -(index + 1);

const NEEDS_FOE = new Set(['normal', 'any', 'adjacentFoe']);

/**
 * The legal actions of one position, from the request alone (I6).
 * @returns {Array<{choice: string, kind: string, moveId?: string, target?: number, switchTo?: number}>}
 */
export const positionOptions = (request, index, battle) => {
    const sideMons = request.side?.pokemon || [];
    const bench = sideMons
        .map((mon, i) => ({ mon, i }))
        .filter(({ mon }) => !mon.active && !String(mon.condition || '').endsWith(' fnt'));
    const switchTo = (kind) => bench.map(({ mon, i }) => ({
        choice: `switch ${i + 1}`, kind, switchTo: i, species: speciesFromDetails(mon.details),
    }));

    if (Array.isArray(request.forceSwitch)) {
        if (!request.forceSwitch[index]) return [{ choice: 'pass', kind: 'pass' }];
        const options = switchTo('replace');
        return options.length ? options : [{ choice: 'pass', kind: 'pass' }];
    }

    const active = request.active?.[index];
    const mine = sideMons[index];
    // A fainted position with no one to send in still lists its moves: it passes.
    if (!active || !mine || String(mine.condition || '').endsWith(' fnt')) return [{ choice: 'pass', kind: 'pass' }];

    const foes = battle.sides[0].active;
    const ally = battle.sides[1].active[1 - index];
    const mega = active.canMegaEvo ? ' mega' : '';
    const options = [];
    (active.moves || []).forEach((move, slot) => {
        if (move.disabled || (move.pp !== undefined && move.pp <= 0)) return;
        const base = `move ${slot + 1}`;
        const target = move.target;
        if (NEEDS_FOE.has(target)) {
            const liveFoes = foes.map((foe, i) => (live(foe) ? i : -1)).filter((i) => i >= 0);
            // No live foe (both fainted mid-turn): any target is legal; the sim retargets.
            for (const i of (liveFoes.length ? liveFoes : [0])) {
                options.push({ choice: `${base} ${foeLoc(i)}${mega}`, kind: 'move', moveId: move.id, target: foeLoc(i) });
            }
        } else if (target === 'adjacentAlly') {
            if (live(ally)) options.push({ choice: `${base} ${allyLoc(1 - index)}${mega}`, kind: 'move', moveId: move.id, target: allyLoc(1 - index) });
        } else if (target === 'adjacentAllyOrSelf') {
            options.push({ choice: `${base} ${allyLoc(index)}${mega}`, kind: 'move', moveId: move.id, target: allyLoc(index) });
        } else {
            options.push({ choice: `${base}${mega}`, kind: 'move', moveId: move.id, target: null });
        }
    });
    const trapped = Boolean(active.trapped || active.maybeTrapped);
    if (!trapped) options.push(...switchTo('switch'));
    return options.length ? options : [{ choice: 'default', kind: 'default' }];
};

/** A double battle's request: two positions (or a refill asked of two). */
export const isDoublesRequest = (request) => (request?.active?.length || request?.forceSwitch?.length || 0) > 1;

const hasSideCondition = (side, id) => Boolean(side.sideConditions?.[id]);

/**
 * What one action is worth, alone. Damage in % of the target's HP (× accuracy),
 * the estimator's unit, so the profile's temperature reads it as in singles.
 */
const scoreAction = (ctx, index, option) => {
    const { est, battle, me: mineAll, foes, threats } = ctx;
    const me = mineAll[index];
    const ally = mineAll[1 - index];
    if (option.kind === 'pass' || option.kind === 'default') return { score: 0, reason: option.kind };
    if (option.kind === 'replace' || option.kind === 'switch') {
        const incoming = battle.sides[1].pokemon[option.switchTo];
        if (!incoming) return { score: -Infinity, reason: 'gone' };
        // Its best hit on the field, minus what the field hits it with.
        const offence = Math.max(0, ...foes.filter(live).map((foe) => est.bestMoveAgainst(incoming, foe).exp));
        const defence = Math.max(0, ...foes.filter(live).map((foe) => est.threatOf(foe, incoming).exp));
        // The ace comes last (the champions' rule, `ace.js`): kept back while another can go.
        const acePenalty = isAce(incoming, ctx.personality) && ctx.benchCount > 1 ? 30 : 0;
        let score = offence - 0.8 * defence - acePenalty;
        if (option.kind === 'switch') {
            const threat = threats[index];
            // Out of a knock-out it can't outspeed, or no voluntary switch at all.
            const doomed = threat.ko > 0.7;
            if (ctx.profile.switching.mode === 'koOnly' && !doomed) return { score: -Infinity, reason: 'switching: koOnly' };
            if (ctx.switchesUsed >= ctx.profile.switching.max) return { score: -Infinity, reason: 'switching: max' };
            const stay = Math.max(0, ...foes.filter(live).map((foe) => est.bestMoveAgainst(me, foe).exp)) - 0.8 * threat.exp;
            score = score - stay - SWITCH_COST;
        }
        return { score, reason: option.kind };
    }

    const move = battle.dex.moves.get(option.moveId);
    if (!live(me)) return { score: 0, reason: 'fainted' };

    // --- damage ----------------------------------------------------------
    if (move.category !== 'Status') {
        if (option.target && option.target > 0) {
            const foe = foes[option.target - 1];
            if (!live(foe)) return { score: 1, reason: 'no target' };
            const d = est.damage(me, foe, option.moveId);
            if (d.immune) return { score: -20, reason: 'immune', hits: [] };
            const value = d.expPct * d.acc + KO_BONUS * d.ko * d.acc;
            return { score: value, reason: 'attack', hits: [{ foe: option.target - 1, exp: d.expPct * d.acc, ko: d.ko * d.acc }] };
        }
        if (move.target === 'allAdjacentFoes' || move.target === 'allAdjacent') {
            const targets = foes.map((foe, i) => ({ foe, i })).filter(({ foe }) => live(foe));
            const spread = targets.length + (move.target === 'allAdjacent' && live(ally) ? 1 : 0) > 1 ? SPREAD : 1;
            const hits = targets.map(({ foe, i }) => {
                const d = est.damage(me, foe, option.moveId);
                return { foe: i, exp: d.immune ? 0 : d.expPct * d.acc * spread, ko: d.immune ? 0 : d.ko * d.acc * (spread < 1 ? 0.6 : 1) };
            });
            let score = hits.reduce((sum, h) => sum + h.exp + KO_BONUS * h.ko, 0);
            let partner = 0;
            if (move.target === 'allAdjacent' && live(ally)) {
                const d = est.damage(me, ally, option.moveId);
                partner = d.immune ? 0 : d.expPct * d.acc * SPREAD * PARTNER_HIT + KO_BONUS * d.ko;
                score -= partner;
            }
            return { score, reason: 'spread', hits, partner };
        }
        return { score: 5, reason: 'attack (self)' };
    }

    // --- the doubles staples ----------------------------------------------
    const id = move.id;
    const mySide = battle.sides[1];
    const threatened = threats[index];
    if (move.stallingMove) {
        // Protect: worth what it blocks, never twice in a row (the sim's odds fall to 1/3).
        if (me.volatiles?.stall) return { score: -10, reason: 'protect again' };
        return { score: 0.7 * threatened.exp + 25 * threatened.ko - 6, reason: 'protect', protects: true };
    }
    if (id === 'fakeout' || id === 'firstimpression') {
        if (me.activeMoveActions > 0) return { score: -Infinity, reason: 'fake out: not first turn' };
        const best = Math.max(0, ...foes.filter(live).map((foe) => est.damage(me, foe, id).expPct));
        return { score: 30 + best, reason: 'fake out' };
    }
    if (id === 'helpinghand') return { score: live(ally) ? 14 : -Infinity, reason: 'helping hand', helps: true };
    if (id === 'followme' || id === 'ragepowder') {
        return { score: live(ally) && threats[1 - index].ko > 0.4 && hpPctOf(me) > 50 ? 22 : 4, reason: 'redirect' };
    }
    if (id === 'tailwind') return { score: hasSideCondition(mySide, 'tailwind') ? -Infinity : 24, reason: 'tailwind' };
    if (id === 'trickroom') return { score: battle.field.pseudoWeather?.trickroom ? -Infinity : 12, reason: 'trick room' };
    if (['reflect', 'lightscreen', 'auroraveil'].includes(id)) return { score: hasSideCondition(mySide, id) ? -Infinity : 18, reason: 'screen' };
    if (move.heal || move.flags?.heal) {
        const missing = 100 - hpPctOf(me);
        return { score: missing > 40 ? 0.6 * missing : -5, reason: 'recovery' };
    }
    if (move.boosts && (move.target === 'self' || move.target === 'adjacentAllyOrSelf' || move.target === 'allySide')) {
        const total = Object.values(move.boosts).reduce((a, b) => a + Math.max(0, b), 0);
        const safe = threatened.exp < ctx.profile.setupThreshold && hpPctOf(me) > 60;
        return { score: safe ? 10 * total : -4, reason: 'setup' };
    }
    if ((move.status || move.volatileStatus === 'confusion') && option.target > 0) {
        const foe = foes[option.target - 1];
        if (!live(foe) || foe.status || (move.status && !foe.runStatusImmunity?.(move.status))) return { score: -Infinity, reason: 'status: no effect' };
        return { score: move.status === 'slp' ? 26 : 16, reason: 'status' };
    }
    return { score: 3, reason: 'other' };
};

/** What only a pair has. */
const pairBonus = (ctx, a, b) => {
    let bonus = 0;
    const parts = {};
    // Focus fire: one foe, two hits.
    if (a.hits?.length && b.hits?.length) {
        for (const ha of a.hits) {
            const hb = b.hits.find((h) => h.foe === ha.foe);
            if (!hb) continue;
            const foe = ctx.foes[ha.foe];
            const left = hpPctOf(foe);
            if (ha.ko > 0.85 || hb.ko > 0.85) {
                // One already knocks it out: the other's hit is mostly wasted.
                const wasted = 0.6 * Math.min(ha.exp, hb.exp);
                bonus -= wasted;
                parts.overkill = -wasted;
            } else if (ha.exp + hb.exp >= left) {
                bonus += 24;
                parts.focus = 24;
            }
        }
    }
    // Helping Hand behind the partner's best hit.
    if (a.helps && b.hits?.length) bonus += 0.5 * b.hits.reduce((s, h) => s + h.exp, 0);
    if (b.helps && a.hits?.length) bonus += 0.5 * a.hits.reduce((s, h) => s + h.exp, 0);
    // An Earthquake beside a partner that Protects costs the partner nothing.
    if (a.partner && b.protects) bonus += a.partner;
    if (b.partner && a.protects) bonus += b.partner;
    if (a.protects && b.protects) {
        bonus -= 10;
        parts.doubleProtect = -10;
    }
    return { bonus, parts };
};

const switchedTo = (option) => (option.kind === 'switch' || option.kind === 'replace' ? option.switchTo : null);

/**
 * @param {{snapshot: object, request: object, p2Lines: string[], seed: number[], turn: number|string,
 *          profileKey: string, championId?: string, aceSpecies?: string}} input
 * @returns {{choice: ?string, trace: ?object}}
 */
export const decideDoubles = ({
    snapshot, request, p2Lines = [], seed, turn, profileKey, championId = 'cynthia', aceSpecies = null,
}) => {
    if (!request || request.wait) return { choice: null, trace: null };
    const started = performance.now();
    const profile = doublesProfileFor(profileKey, championId);
    const base = personalityFor(championId);
    const personality = aceSpecies ? { ...base, aceSpecies } : base;
    const tag = `${turn}:${p2Lines.length}`;
    const knowledge = knowledgeFrom(p2Lines);
    const fogged = fogClone(snapshot, knowledge);
    const est = createEstimator(estimationClone(fogged.toJSON()));
    const { battle } = est;

    const me = [0, 1].map((i) => battle.sides[1].active[i] || null);
    const foes = [0, 1].map((i) => battle.sides[0].active[i] || null);
    const threats = me.map((mon) => (live(mon)
        ? foes.filter(live).reduce((worst, foe) => {
            const t = est.threatOf(foe, mon);
            return { exp: worst.exp + t.exp, ko: Math.max(worst.ko, t.ko) };
        }, { exp: 0, ko: 0 })
        : { exp: 0, ko: 0 }));
    const ctx = {
        est,
        battle,
        profile,
        personality,
        me,
        foes,
        threats,
        benchCount: battle.sides[1].pokemon.filter((mon) => !mon.isActive && live(mon)).length,
        // Her voluntary switches so far: every send-in but the two leads and the refills after a faint.
        switchesUsed: Math.max(0, p2Lines.filter((l) => /^\|switch\|p2[ab]:/.test(l)).length - 2
            - p2Lines.filter((l) => /^\|faint\|p2[ab]:/.test(l)).length),
    };

    const positions = [0, 1].map((index) => positionOptions(request, index, battle)
        .map((option) => ({ option, ...scoreAction(ctx, index, option) })));

    const pairs = [];
    for (const a of positions[0]) {
        for (const b of positions[1]) {
            if (!Number.isFinite(a.score) || !Number.isFinite(b.score)) continue;
            const sa = switchedTo(a.option);
            if (sa !== null && sa === switchedTo(b.option)) continue;
            const { bonus, parts } = pairBonus(ctx, a, b);
            pairs.push({
                option: { choice: `${a.option.choice}, ${b.option.choice}` },
                a,
                b,
                final: a.score + b.score + bonus,
                parts,
            });
        }
    }
    // Everything filtered (it can happen): the sim's own default is legal.
    if (!pairs.length) return { choice: 'default', trace: { aiVersion: DOUBLES_AI_VERSION, turn, profile: profile.key, chosen: 'default', forced: true } };

    // The pick, then the sim's word on it: a refused pair is never sent (I6).
    const probe = estimationClone(snapshot).getSide('p2');
    const rng = rngFor(seed, tag, 'ai-doubles');
    const remaining = pairs.slice();
    let chosen = null;
    let roll = null;
    while (remaining.length) {
        const picked = pick(remaining, profile, rng);
        if (probe.choose(picked.chosen.option.choice)) {
            chosen = picked.chosen;
            roll = picked.roll;
            break;
        }
        remaining.splice(remaining.indexOf(picked.chosen), 1);
    }
    const choice = chosen ? chosen.option.choice : 'default';
    const round = (n) => (Number.isFinite(n) ? Math.round(n * 10) / 10 : n);
    const top = pairs.slice().sort((x, y) => y.final - x.final).slice(0, 6);
    return {
        choice,
        trace: {
            aiVersion: DOUBLES_AI_VERSION,
            turn,
            profile: profile.key,
            candidates: top.map((pair) => ({
                choice: pair.option.choice,
                final: round(pair.final),
                reasons: [pair.a.reason, pair.b.reason],
                ...(Object.keys(pair.parts).length ? { parts: Object.fromEntries(Object.entries(pair.parts).map(([k, v]) => [k, round(v)])) } : {}),
            })),
            chosen: choice,
            roll: roll === null ? null : Math.round(roll * 1000) / 1000,
            estimateFallbacks: est.fallbacks,
            ms: Math.round(performance.now() - started),
        },
    };
};
