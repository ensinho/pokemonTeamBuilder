import { Dex, PRNG, Teams } from '@pkmn/sim';

import { generateRandomTeam } from '../randomTeams.js';
import { CHAMPIONS, DIFFICULTY_BY_WEEKDAY, LEVEL } from './constants.js';
import { daysBetween, weekdayOf } from './day.js';
import { megaFor } from './megaPool.js';
import { poolFor } from './pool.js';
import { hashSeed } from './seed.js';

/**
 * Today's champion team — a pure function of the day.
 *
 * Fixed shape (decided 2026-10-14): **1 ace + 3 frequent + 1 occasional + 1
 * wildcard**, for every champion. The ace (Garchomp; one of Blue's starters,
 * `aceFor`; Steven's Mega of the day, `megaPool.js`) always closes; the lead is
 * one of the frequent three; the occasional and the wildcard fall somewhere in
 * slots 2–5.
 *
 * ## Why cycles, not "reroll if it matches the last 7 days"
 *
 * The plan's first draft rerolled a day whose lineup matched one of the seven
 * before it. But each of those days was itself possibly rerolled against *its*
 * seven predecessors, so computing one day means computing all of history —
 * O(days since launch) on every cold start. Instead the 40 possible cores
 * (3-of-5 frequent × 1-of-4 occasional) are dealt in shuffled cycles: within a
 * cycle no core repeats, and the first seven of each cycle are kept clear of
 * the last seven of the previous one. That is O(1) per day and makes a repeat
 * inside any seven-day window impossible by construction. The wildcard, drawn
 * from hundreds of species, only adds variety on top.
 */

/** Day zero of the cycles. Any fixed date works; changing it reshuffles history. */
const EPOCH = '2026-10-12';
const NO_REPEAT_DAYS = 7;

export const DIFFICULTIES = ['dp', 'platinum', 'rematch', 'world'];

export const difficultyFor = (dayKey) => DIFFICULTY_BY_WEEKDAY[weekdayOf(dayKey)];

const combinations = (items, k) => {
    if (k === 0) return [[]];
    if (items.length < k) return [];
    const [head, ...rest] = items;
    return [
        ...combinations(rest, k - 1).map((combo) => [head, ...combo]),
        ...combinations(rest, k),
    ];
};

const shuffled = (items, prng) => {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i -= 1) {
        const j = prng.random(i + 1);
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
};

const coresCache = new Map();
/** Every legal core (frequent trio + one occasional) for a champion, in a fixed order. */
const coresFor = (championId) => {
    if (!coresCache.has(championId)) {
        const pool = poolFor(championId);
        const frequent = pool.filter((entry) => entry.tier === 'frequent').map((entry) => entry.species);
        const occasional = pool.filter((entry) => entry.tier === 'occasional').map((entry) => entry.species);
        const cores = [];
        for (const trio of combinations(frequent, 3)) {
            for (const extra of occasional) cores.push({ frequent: trio, occasional: extra, key: [...trio, extra].join('+') });
        }
        coresCache.set(championId, cores);
    }
    return coresCache.get(championId);
};

const rawCycle = (championId, cycle) => shuffled(coresFor(championId), new PRNG(hashSeed('champion-cycle', championId, cycle)));

const cycleCache = new Map();
/**
 * The order cores are dealt in during one cycle. Only the first seven are ever
 * moved (swapped with the middle), so a cycle's last seven are its raw last
 * seven — which is what lets the next cycle check against them without
 * recursing into earlier history.
 */
const cycleOrder = (championId, cycle) => {
    const cacheKey = `${championId}:${cycle}`;
    if (cycleCache.has(cacheKey)) return cycleCache.get(cacheKey);
    const order = rawCycle(championId, cycle);
    if (order.length >= NO_REPEAT_DAYS * 3) {
        const previousTail = new Set(rawCycle(championId, cycle - 1).slice(-NO_REPEAT_DAYS).map((core) => core.key));
        for (let i = 0; i < NO_REPEAT_DAYS; i += 1) {
            if (!previousTail.has(order[i].key)) continue;
            for (let j = NO_REPEAT_DAYS; j < order.length - NO_REPEAT_DAYS; j += 1) {
                if (!previousTail.has(order[j].key)) {
                    [order[i], order[j]] = [order[j], order[i]];
                    break;
                }
            }
        }
    }
    if (cycleCache.size > 64) cycleCache.clear();
    cycleCache.set(cacheKey, order);
    return order;
};

/** The day's frequent trio and occasional. */
export const coreFor = (dayKey, championId) => {
    const cores = coresFor(championId);
    const index = daysBetween(EPOCH, dayKey);
    const cycle = Math.floor(index / cores.length);
    const position = index - cycle * cores.length;
    return cycleOrder(championId, cycle)[position];
};

const speciesOf = (name) => Dex.species.get(name);

const isWildcardCandidate = (species, takenSpecies) => species.exists
    && !species.nfe
    && !takenSpecies.has(speciesOf(species.baseSpecies).id)
    && !species.tags.includes('Restricted Legendary')
    && !species.tags.includes('Mythical');

/**
 * The wildcard brings no type that would be on three or more members, and
 * shares at most one type with the rest. Only its own types are counted: Blue's
 * regulars can already be three Flying-types (Pidgeot, Gyarados, Aerodactyl),
 * which is his team, not the wildcard's doing. Cynthia's five never repeat a
 * type three times, so for her this is the check it always was.
 */
const typesFit = (wildcardTypes, otherTypeLists) => {
    const others = otherTypeLists.flat();
    if (wildcardTypes.filter((type) => others.includes(type)).length > 1) return false;
    return wildcardTypes.every((type) => others.filter((other) => other === type).length + 1 < 3);
};

const wildcardCache = new Map();
/**
 * The day's surprise: one competitive set from Showdown's random-battle
 * generator (`randomTeams.js`), rerolled with the next seed until it fits.
 *
 * Never a species already on the team: none of the champion's pool, and not
 * the base form of the day's Mega (Steven's ace is outside his pool).
 *
 * @param {string} dayKey
 * @param {string[]} teamSpecies the five fixed members, to check types against —
 *        a Mega by its forme name, so its own types count (Mega Charizard X is
 *        Fire/Dragon, not Fire/Flying)
 * @returns {{species: string, dexNum: number, showdownText: string}}
 */
export const wildcardFor = (dayKey, championId, teamSpecies) => {
    const cacheKey = `${championId}:${dayKey}`;
    if (wildcardCache.has(cacheKey)) return wildcardCache.get(cacheKey);

    const takenSpecies = new Set([
        ...poolFor(championId).map((entry) => speciesOf(entry.species).id),
        ...teamSpecies.map((name) => speciesOf(speciesOf(name).baseSpecies).id),
    ]);
    const otherTypes = teamSpecies.map((name) => speciesOf(name).types);
    for (let attempt = 0; attempt < 50; attempt += 1) {
        const { showdownText } = generateRandomTeam({ seed: hashSeed('wildcard', championId, dayKey, attempt) });
        for (const set of Teams.import(showdownText)) {
            const species = speciesOf(set.species);
            if (!isWildcardCandidate(species, takenSpecies) || !typesFit(species.types, otherTypes)) continue;
            set.level = LEVEL;
            const result = { species: species.name, dexNum: species.num, showdownText: Teams.export([set]).trim() };
            if (wildcardCache.size > 32) wildcardCache.clear();
            wildcardCache.set(cacheKey, result);
            return result;
        }
    }
    throw new Error(`No wildcard fits ${dayKey}.`);
};

const isMegaChampion = (championId) => CHAMPIONS[championId]?.ace === 'mega';

/** The Mega of the day for a champion whose ace is one (Steven), drawn against the day's core. */
export const dayMegaFor = (dayKey, championId) => {
    if (!isMegaChampion(championId)) return null;
    const { frequent, occasional } = coreFor(dayKey, championId);
    return megaFor(dayKey, championId, { difficulty: difficultyFor(dayKey), teamSpecies: [...frequent, occasional] });
};

/**
 * The day's ace, who always closes. Cynthia has one (Garchomp). Blue has the
 * three starters and brings one a day, never beside the member its team never
 * has in the games (`excludes`) — unless the day's trio holds all three of
 * those, when any ace will do. Steven's is the Mega of the day, named by its
 * base form (`Metagross`): that is the name the AI keeps it by
 * (`ai/ace.js`), before and after it Mega Evolves.
 */
export const aceFor = (dayKey, championId = 'cynthia') => {
    if (isMegaChampion(championId)) return dayMegaFor(dayKey, championId).species;
    const aces = poolFor(championId).filter((entry) => entry.tier === 'core');
    if (aces.length === 1) return aces[0].species;
    const { frequent, occasional } = coreFor(dayKey, championId);
    const fits = aces.filter((entry) => !entry.excludes || ![...frequent, occasional].includes(entry.excludes));
    const choices = fits.length ? fits : aces;
    return choices[new PRNG(hashSeed('ace', championId, dayKey)).random(choices.length)].species;
};

/**
 * The six, in the order they are sent out.
 *
 * @returns {Array<{species: string, dexNum: number, tier: string, variantKey: string, wildcard?: true, mega?: string}>}
 */
export const championLineupFor = (dayKey, championId = 'cynthia') => {
    const pool = poolFor(championId);
    const difficulty = difficultyFor(dayKey);
    const byName = new Map(pool.map((entry) => [entry.species, entry]));
    const core = coreFor(dayKey, championId);
    const prng = new PRNG(hashSeed('champion', championId, dayKey));

    // Lead: weighted among the frequent trio (Spiritomb weighs most, as in DPPt).
    const weights = core.frequent.map((name) => Math.max(1, byName.get(name).leadWeight));
    let roll = prng.random(weights.reduce((sum, w) => sum + w, 0));
    let leadIndex = 0;
    while (roll >= weights[leadIndex]) {
        roll -= weights[leadIndex];
        leadIndex += 1;
    }
    const lead = core.frequent[leadIndex];
    const ace = aceFor(dayKey, championId);
    const mega = dayMegaFor(dayKey, championId);

    const fixed = [lead, ...core.frequent.filter((name) => name !== lead), core.occasional, mega ? mega.mega : ace];
    const wildcard = wildcardFor(dayKey, championId, fixed);
    const middle = shuffled([...core.frequent.filter((name) => name !== lead), core.occasional, '?wildcard'], prng);

    return [lead, ...middle, ace].map((name) => {
        if (name === '?wildcard') {
            return { species: wildcard.species, dexNum: wildcard.dexNum, tier: 'wildcard', variantKey: 'random', wildcard: true };
        }
        if (mega && name === ace) {
            return { species: mega.species, dexNum: mega.dexNum, tier: 'core', variantKey: difficulty, mega: mega.mega };
        }
        const entry = byName.get(name);
        return { species: entry.species, dexNum: entry.dexNum, tier: entry.tier, variantKey: difficulty };
    });
};

/** The champion's team as Showdown text, every member at the challenge level. */
export const championTeamTextFor = (dayKey, championId = 'cynthia') => {
    const pool = poolFor(championId);
    const byName = new Map(pool.map((entry) => [entry.species, entry]));
    const lineup = championLineupFor(dayKey, championId);
    const fixedSpecies = lineup.filter((mon) => !mon.wildcard).map((mon) => mon.mega || mon.species);
    return lineup.map((mon) => {
        if (mon.wildcard) return wildcardFor(dayKey, championId, fixedSpecies).showdownText;
        if (mon.mega) return dayMegaFor(dayKey, championId).showdownText;
        return byName.get(mon.species).variants[mon.variantKey].showdownText;
    }).join('\n\n');
};

/**
 * What the public day document may show: no sets, and no wildcard species.
 * The Mega of the day is shown, forme included (Enzo, 2026-12-19).
 */
export const publicLineup = (lineup) => lineup.map((mon) => {
    if (mon.wildcard) return { wildcard: true };
    if (mon.mega) return { species: mon.species, dexNum: mon.dexNum, mega: mon.mega };
    return { species: mon.species, dexNum: mon.dexNum };
});

export const championInfo = (championId) => CHAMPIONS[championId];
