/**
 * A double battle's turn, one position at a time (2026-12-19, F3).
 *
 * The sim wants one line per side per turn — `move 1 2, switch 4` — and the
 * battle screen's menus pick one thing at a time. This is the part in between:
 * which position is choosing now, what it may choose (a single-battle-shaped
 * request the existing menus already draw), whether its move needs a target
 * and which ones it can take, and the line the picks add up to.
 *
 * **The analogy is a table-football player:** you pick the player, then point
 * at the goal you want — on the field itself. A move that names one Pokémon
 * asks where; one that hits everyone (Earthquake, Heat Wave) or no one
 * (Protect) never asks, and a move with a single live target takes it.
 *
 * Every rule here was measured in the sim (`gen9doublesubers`, 0.10.11):
 *  - target numbers are the chooser's view: `1`/`2` the foe's a/b, `-1`/`-2`
 *    your own a/b. `move 1 1` hits `p2a`.
 *  - a spread or self move refuses a target ("You can't choose a target for
 *    Earthquake"); Helping Hand (`adjacentAlly`) needs one (`-2`).
 *  - a position left empty after a faint still lists its moves in the
 *    request, and answers `pass`; `pass` from a Pokémon that can act is refused.
 *  - both positions forced to switch with one Pokémon left: `switch 3, pass`
 *    (`switch 3` alone is "Incomplete choice").
 *  - **One Mega per battle** in PvP (no Multi Mega Mod): two at once is
 *    refused, so the second position's MEGA is off once the first armed one.
 *    Tera and Z, once a battle each, follow the same rule.
 *
 * Pure: tested in `doublesTurn.test.js` against real sim requests.
 */

/** The move targets the sim asks a position for, in a double battle. */
export const NEEDS_TARGET = new Set(['normal', 'any', 'adjacentFoe', 'adjacentAlly', 'adjacentAllyOrSelf']);

/** A target number → where it points: `1` → the foe's a, `-2` → your own b. */
export const locSpot = (loc) => ({ side: loc > 0 ? 'theirs' : 'mine', slot: Math.abs(loc) === 1 ? 'a' : 'b' });

/**
 * Every target this move could take from position `index` (0 or 1), in the
 * order the picker draws them, each with who stands there now.
 *
 * @param {{target?: string}} move  a request move (`readMyRequest`)
 * @param {number} index            the choosing position
 * @param {{mine?: object, theirs?: object}} field  `readBattleField`'s
 * @returns {Array<{loc: number, side: 'mine'|'theirs', slot: 'a'|'b', mon: object|null, ally: boolean, self: boolean, live: boolean}>}
 */
export const targetOptions = (move, index, field) => {
    if (!move || !NEEDS_TARGET.has(move.target)) return [];
    const self = -(index + 1);
    const ally = index === 0 ? -2 : -1;
    const locs = move.target === 'adjacentFoe' ? [1, 2]
        : move.target === 'adjacentAlly' ? [ally]
            : move.target === 'adjacentAllyOrSelf' ? [self, ally]
                : [1, 2, ally];
    return locs.map((loc) => {
        const { side, slot } = locSpot(loc);
        const mon = field?.[side]?.slots?.[slot] || null;
        return { loc, side, slot, mon, ally: loc === ally, self: loc === self, live: Boolean(mon && !mon.fainted) };
    });
};

/**
 * The target to take without asking — the only live one, or the first when
 * none is (the move will fail, as the sim decides) — else null: ask.
 */
export const autoTarget = (options = []) => {
    if (!options.length) return null;
    const live = options.filter((option) => option.live);
    if (live.length === 1) return live[0].loc;
    if (live.length === 0) return options[0].loc;
    return null;
};

/** `move 2 mega` aimed at `1` → `move 2 1 mega`: the target goes before the gimmick. */
export const withTarget = (choice, loc) => (loc == null ? choice : String(choice).replace(/^move (\d)/, `move $1 ${loc}`));

const switchedTo = (pick) => {
    const match = /^switch (\d)/.exec(pick?.choice || '');
    return match ? Number(match[1]) : null;
};

/** Who can still come in, after the earlier positions' picks took theirs. */
export const benchLeft = (request, picks = []) => {
    const taken = new Set(picks.map(switchedTo).filter(Boolean));
    return (request?.switches || []).filter((mon) => !taken.has(mon.slot));
};

/** The gimmicks the earlier picks spent: `{ mega, terastallize, zmove }`. */
export const gimmicksSpent = (picks = []) => {
    const spent = { mega: false, terastallize: false, zmove: false };
    for (const pick of picks) {
        const match = / (mega|terastallize|zmove)$/.exec(pick?.choice || '');
        if (match) spent[match[1]] = true;
    }
    return spent;
};

/** Whether position `index` has anything to choose (else it answers `pass`). */
export const slotChooses = (request, index, picks = []) => {
    const slot = request?.actives?.[index];
    if (!slot) return false;
    if (request.kind === 'switch') return Boolean(slot.forced) && benchLeft(request, picks.slice(0, index)).length > 0;
    return request.kind === 'move' && !slot.fainted;
};

/** The position choosing now, given the picks so far (one per position, in order); -1 once the turn is complete. */
export const nextSlot = (request, picks = []) => {
    const count = request?.actives?.length || 0;
    for (let index = 0; index < count; index += 1) {
        if (picks[index]) continue;
        if (slotChooses(request, index, picks)) return index;
    }
    return -1;
};

/**
 * Position `index`'s ask, in the shape the single-battle menus draw
 * (`useBattleCommands`): its moves, who can come in now, and the gimmicks an
 * earlier position has not spent this turn.
 */
export const slotRequest = (request, index, picks = []) => {
    const slot = request?.actives?.[index];
    if (!slot) return request;
    const earlier = picks.slice(0, index);
    const switches = benchLeft(request, earlier);
    const base = { teamSize: request.teamSize, switches, slotIndex: index, species: slot.species, doubles: true };
    if (request.kind === 'switch') {
        return { ...base, kind: 'switch', moves: [], ...(request.reviving ? { reviving: true } : {}) };
    }
    const spent = gimmicksSpent(earlier);
    return {
        ...base,
        kind: 'move',
        moves: slot.moves,
        canMega: Boolean(slot.canMega) && !spent.mega,
        canTera: spent.terastallize ? null : slot.canTera || null,
        canZ: Boolean(slot.canZ) && !spent.zmove,
    };
};

/**
 * What a move that needs no aim says about where it lands, in a double
 * battle: `both` for one that hits the two foes (Heat Wave, Rock Slide),
 * `partner` for one that hits everyone beside it, your partner too
 * (Earthquake, Surf) — a warning, never a block: an Earthquake beside a
 * Flying type is the plan. Anything else: null.
 */
export const spreadOf = (move) => {
    if (move?.target === 'allAdjacentFoes') return 'both';
    if (move?.target === 'allAdjacent') return 'partner';
    return null;
};

/** The turn's line for the sim: one answer per position, `pass` where there was nothing to choose. */
export const turnChoice = (request, picks = []) => {
    const count = request?.actives?.length || 1;
    return Array.from({ length: count }, (_, index) => picks[index]?.choice || 'pass').join(', ');
};

/** How the console says what was chosen: `Earthquake · Heat Wave → Pidgey`. */
export const turnLabel = (picks = []) => picks.map((pick) => pick?.label).filter(Boolean).join(' · ');
