import { snapshot } from '../../challenge/engine.js';
import { createEstimator } from '../estimate.js';
import { estimationClone } from '../fog.js';
import { legalOptions } from '../options.js';

/**
 * Sparring partners for the arena (`scripts/ai-arena.mjs`) and for self-play
 * data (`scripts/ai-dataset.mjs`). They play either side and see the whole
 * battle — they are yardsticks, not players to be fair to.
 *
 *  - `random`  a uniformly random legal choice.
 *  - `greedy`  the move with the highest immediate expected damage; switches
 *              only when forced, into whoever hits hardest.
 *  - `epsilon` greedy, but random `epsilon`% of the time (default 25) — self-play variety.
 */

const sideIndex = (side) => (side === 'p1' ? 0 : 1);

const greedyChoice = (battle, side, request) => {
    const options = legalOptions(request);
    const est = createEstimator(estimationClone(snapshot(battle)));
    const mine = est.battle.sides[sideIndex(side)];
    const theirs = est.battle.sides[1 - sideIndex(side)];
    const foe = theirs.active[0];
    if (!foe || foe.fainted) return options[0].choice;

    let best = options[0];
    let bestValue = -Infinity;
    for (const option of options) {
        let value;
        if (option.kind === 'move') {
            const d = est.damage(mine.active[0], foe, option.moveId);
            value = d.status || d.immune ? 0 : d.expPct * d.acc;
        } else if (option.kind === 'switch' && request.forceSwitch) {
            value = est.bestMoveAgainst(mine.pokemon[option.slot], foe).exp;
        } else {
            value = -1;
        }
        if (value > bestValue) {
            bestValue = value;
            best = option;
        }
    }
    return best.choice;
};

export const robotChoice = (kind, battle, side, request, prng, epsilon = 25) => {
    const options = legalOptions(request);
    if (!options.length) return null;
    if (kind === 'random' || (kind === 'epsilon' && prng.random(100) < epsilon)) return options[prng.random(options.length)].choice;
    return greedyChoice(battle, side, request);
};

export const ROBOTS = ['random', 'greedy', 'epsilon'];

const FOE_TARGETED = new Set(['normal', 'any', 'adjacentFoe']);
const SPREAD_TARGETS = new Set(['allAdjacentFoes', 'allAdjacent']);
const alive = (mon) => Boolean(mon) && !mon.fainted && mon.hp > 0;

/**
 * The robots in a double battle (2026-12-19, F4): one action per position,
 * joined by a comma. Target numbers are relative to the side choosing — `1`/`2`
 * the other side's a/b, `-1`/`-2` its own — so the same code plays p1 or p2.
 *
 *  - `random`  a random legal action per position (a random live foe as target).
 *  - `greedy`  each position's hardest expected hit, a spread move at ×0.75 a
 *              foe it reaches; never Protects or switches unless forced.
 *  - `epsilon` greedy, random `epsilon`% of the time.
 *
 * The arena falls back to `default` if the sim refuses a pair; these never
 * pick two replacements into the same Pokémon, which is the only pair the
 * per-position view can get wrong.
 */
export const doublesRobotChoice = (kind, battle, side, request, prng, epsilon = 25) => {
    if (request.wait) return null;
    const mons = request.side?.pokemon || [];
    if (request.forceSwitch) {
        const taken = new Set();
        const est = kind === 'random' ? null : createEstimator(estimationClone(snapshot(battle)));
        const foes = est ? est.battle.sides[1 - sideIndex(side)].active.filter(alive) : [];
        return request.forceSwitch.map((must) => {
            if (!must) return 'pass';
            const bench = mons.map((mon, i) => ({ mon, i })).filter(({ mon, i }) => !mon.active && !mon.condition.endsWith(' fnt') && !taken.has(i));
            if (!bench.length) return 'pass';
            let pickIndex = bench[prng.random(bench.length)].i;
            if (est && foes.length) {
                const mine = est.battle.sides[sideIndex(side)].pokemon;
                const value = ({ i }) => Math.max(...foes.map((foe) => est.bestMoveAgainst(mine[i], foe).exp));
                pickIndex = bench.reduce((best, entry) => (value(entry) > value(best) ? entry : best)).i;
            }
            taken.add(pickIndex);
            return `switch ${pickIndex + 1}`;
        }).join(', ');
    }

    const random = kind === 'random' || (kind === 'epsilon' && prng.random(100) < epsilon);
    const est = random ? null : createEstimator(estimationClone(snapshot(battle)));
    const field = (est ? est.battle : battle).sides;
    const theirs = field[1 - sideIndex(side)].active;
    const liveFoes = theirs.map((mon, i) => (alive(mon) ? i + 1 : null)).filter(Boolean);
    return request.active.map((slot, i) => {
        if (mons[i]?.condition.endsWith(' fnt')) return 'pass';
        const usable = slot.moves.map((move, k) => ({ move, k })).filter(({ move }) => !move.disabled && (move.pp === undefined || move.pp > 0));
        if (!usable.length) return 'move 1';
        const aim = ({ move, k }, loc) => {
            if (FOE_TARGETED.has(move.target)) return `move ${k + 1} ${loc || liveFoes[0] || 1}`;
            if (move.target === 'adjacentAlly') return `move ${k + 1} -${i === 0 ? 2 : 1}`;
            if (move.target === 'adjacentAllyOrSelf') return `move ${k + 1} -${i + 1}`;
            return `move ${k + 1}`;
        };
        if (random) {
            const entry = usable[prng.random(usable.length)];
            return aim(entry, liveFoes.length ? liveFoes[prng.random(liveFoes.length)] : 1);
        }
        const me = field[sideIndex(side)].active[i];
        let best = { value: -1, choice: aim(usable[0]) };
        for (const entry of usable) {
            const hit = (foe) => {
                const d = est.damage(me, foe, entry.move.id);
                return d.status || d.immune ? 0 : d.expPct * d.acc;
            };
            if (SPREAD_TARGETS.has(entry.move.target)) {
                const value = 0.75 * theirs.filter(alive).reduce((sum, foe) => sum + hit(foe), 0);
                if (value > best.value) best = { value, choice: aim(entry) };
            } else if (FOE_TARGETED.has(entry.move.target)) {
                for (const loc of liveFoes) {
                    const value = hit(theirs[loc - 1]);
                    if (value > best.value) best = { value, choice: aim(entry, loc) };
                }
            }
        }
        return best.choice;
    }).join(', ');
};
