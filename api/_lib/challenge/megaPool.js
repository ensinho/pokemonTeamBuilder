import { Dex, PRNG } from '@pkmn/sim';

import { DIFFICULTY_BY_WEEKDAY } from './constants.js';
import { daysBetween, weekdayOf } from './day.js';
import { MEGA_SETS, SUNDAY_MEGA } from './megaSets.js';
import { block } from './pool.js';
import { hashSeed } from './seed.js';

/**
 * The Mega of the day — a pure function of the day, like the rest of the
 * lineup (rotation.js). Steven closes with it Monday to Saturday; on Sunday it
 * is always Mega Metagross (`SUNDAY_MEGA`).
 *
 * Each tier (`megaSets.js`) has its own calendar: Monday and Tuesday are the
 * `dp` tier's days 0 and 1 of a week, so a tier's Megas are dealt in shuffled
 * cycles over *its* days, the way `cycleOrder` deals the cores. Within a cycle
 * no Mega repeats; a cycle never opens with the Mega the previous one closed
 * on. A tier has at most two consecutive days in any seven, so that rules out a
 * repeat inside a week — and the tiers are disjoint, so no Mega crosses tiers.
 *
 * **Species Clause.** The Mega's base form may already be on the team (Steven
 * brings Skarmory most days; Mega Skarmory is a `dp` Mega). Then the day takes
 * the first Mega half a cycle ahead that clashes with no one and is neither
 * neighbour's — a substitute from weeks away, never from the next day.
 */

/** Day zero of the Mega cycles. Any fixed date works; changing it reshuffles them. */
const EPOCH = '2026-10-12';

const tierCache = new Map();
const tierList = (tier) => {
    if (!tierCache.has(tier)) tierCache.set(tier, MEGA_SETS.filter((entry) => entry.tier === tier));
    return tierCache.get(tier);
};

/** How many days of this difficulty came before `dayKey`, counted from EPOCH. */
export const tierDayIndex = (dayKey, difficulty) => {
    const days = daysBetween(EPOCH, dayKey);
    const startWeekday = weekdayOf(EPOCH);
    const perWeek = DIFFICULTY_BY_WEEKDAY.filter((key) => key === difficulty).length;
    const weeks = Math.floor(days / 7);
    let index = weeks * perWeek;
    for (let day = weeks * 7; day < days; day += 1) {
        if (DIFFICULTY_BY_WEEKDAY[(startWeekday + day) % 7] === difficulty) index += 1;
    }
    return index;
};

const shuffled = (items, prng) => {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i -= 1) {
        const j = prng.random(i + 1);
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
};

const rawCycle = (championId, tier, cycle) => shuffled(tierList(tier), new PRNG(hashSeed('mega-cycle', championId, tier, cycle)));

const cycleCache = new Map();
/** Only the first entry ever moves (swapped with the middle), so a cycle's last is its raw last. */
const cycleOrder = (championId, tier, cycle) => {
    const cacheKey = `${championId}:${tier}:${cycle}`;
    if (cycleCache.has(cacheKey)) return cycleCache.get(cacheKey);
    const order = rawCycle(championId, tier, cycle);
    const previousLast = rawCycle(championId, tier, cycle - 1).at(-1);
    if (order[0] === previousLast) {
        const middle = Math.floor(order.length / 2);
        [order[0], order[middle]] = [order[middle], order[0]];
    }
    if (cycleCache.size > 64) cycleCache.clear();
    cycleCache.set(cacheKey, order);
    return order;
};

const baseOf = (entry) => Dex.species.get(entry.mega).baseSpecies;

/**
 * The Mega's spread, from its nature: an attacker puts everything in its
 * attacking stat and Speed, a wall in HP and the defence its nature raises.
 * Only the sixth gets one — the regulars keep the even 84s (`pool.js`), so
 * the Mega is the member that hits like a Mega on every day of the week.
 */
const SPREAD_BY_NATURE_STAT = {
    atk: '4 HP / 252 Atk / 252 Spe',
    spa: '4 HP / 252 SpA / 252 Spe',
    spe: null, // Jolly / Timid: the attacking stat is the set's, below
    def: '252 HP / 252 Def / 4 SpD',
    spd: '252 HP / 4 Def / 252 SpD',
};
const spreadOf = (entry) => {
    if (entry.evs) return entry.evs;
    const plus = Dex.natures.get(entry.nature).plus;
    if (plus && SPREAD_BY_NATURE_STAT[plus]) return SPREAD_BY_NATURE_STAT[plus];
    const physical = entry.moves.filter((name) => Dex.moves.get(name).category === 'Physical').length;
    const special = entry.moves.filter((name) => Dex.moves.get(name).category === 'Special').length;
    return physical >= special ? SPREAD_BY_NATURE_STAT.atk : SPREAD_BY_NATURE_STAT.spa;
};

/**
 * Everything the day needs about a Mega: the set (server-only) and what the
 * public day document may show.
 */
const describe = (entry) => {
    const forme = Dex.species.get(entry.mega);
    const base = Dex.species.get(forme.baseSpecies);
    return {
        mega: forme.name,
        species: base.name,
        dexNum: base.num,
        types: [...forme.types],
        stone: forme.requiredItem,
        ability: forme.abilities[0],
        tier: entry.tier,
        source: entry.source,
        showdownText: block({
            species: base.name,
            item: forme.requiredItem,
            ability: entry.ability,
            nature: entry.nature,
            evs: spreadOf(entry),
            moves: entry.moves,
        }),
    };
};

const megaCache = new Map();
/**
 * @param {string} dayKey
 * @param {string} championId
 * @param {{difficulty: string, teamSpecies: string[]}} context the day's
 *        difficulty and the five other members (the wildcard is drawn after).
 * @returns {{mega: string, species: string, dexNum: number, types: string[], stone: string,
 *            ability: string, tier: string, source: string, showdownText: string}}
 */
export const megaFor = (dayKey, championId, { difficulty, teamSpecies }) => {
    if (difficulty === 'world') return describe(SUNDAY_MEGA);
    const cacheKey = `${championId}:${dayKey}`;
    if (megaCache.has(cacheKey)) return megaCache.get(cacheKey);

    const list = tierList(difficulty);
    if (!list.length) throw new Error(`No Mega tier "${difficulty}".`);
    const index = tierDayIndex(dayKey, difficulty);
    const cycle = Math.floor(index / list.length);
    const position = index - cycle * list.length;
    const order = cycleOrder(championId, difficulty, cycle);

    const taken = new Set(teamSpecies.map((name) => Dex.species.get(name).baseSpecies));
    const clashes = (entry) => taken.has(baseOf(entry));
    let chosen = order[position];
    if (clashes(chosen)) {
        const previous = position > 0 ? order[position - 1] : cycleOrder(championId, difficulty, cycle - 1).at(-1);
        const next = position < order.length - 1 ? order[position + 1] : cycleOrder(championId, difficulty, cycle + 1)[0];
        const half = Math.floor(order.length / 2);
        chosen = null;
        for (let step = 0; step < order.length && !chosen; step += 1) {
            const candidate = order[(position + half + step) % order.length];
            if (!clashes(candidate) && candidate !== previous && candidate !== next) chosen = candidate;
        }
        if (!chosen) throw new Error(`No Mega fits ${dayKey}.`);
    }

    const result = describe(chosen);
    if (megaCache.size > 32) megaCache.clear();
    megaCache.set(cacheKey, result);
    return result;
};

/** What the public day document shows: the Mega is revealed (Enzo, 2026-12-19), its set is not. */
export const publicMega = ({ mega, species, dexNum, types, stone, ability }) => ({ forme: mega, species, dexNum, types, stone, ability });
