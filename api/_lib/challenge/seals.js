/**
 * Battle seals (2026-12-19, F2 · B6): what a win was like, stamped by the
 * server on the result and counted on the trainer's public profile.
 *
 *   flawless     — not one of the player's Pokémon fainted.
 *   swift        — the win took SWIFT_TURNS turns or fewer.
 *   megaBreaker  — the champion brought a Mega (Steven's sixth) and the player
 *                  won without Mega Evolving one of their own.
 *
 * Read from the player's channel (`match.lines.p1`), which carries every public
 * line; a loss earns none. The order is SEALS' order, so the result and the
 * card list them the same way.
 */
export const SEALS = ['flawless', 'swift', 'megaBreaker'];

export const SWIFT_TURNS = 10;

const FAINT_P1 = /^\|faint\|p1[a-d]?:/;
const MEGA_P1 = /^\|-mega\|p1[a-d]?:/;

/**
 * @param {string[]} lines the player's log
 * @param {{ won: boolean, turns: number, championMega: boolean }} facts
 * @returns {string[]} seal ids, in SEALS order
 */
export const sealsOf = (lines = [], { won, turns, championMega = false }) => {
    if (!won) return [];
    const earned = new Set();
    if (!lines.some((line) => FAINT_P1.test(line))) earned.add('flawless');
    if (Number.isFinite(turns) && turns <= SWIFT_TURNS) earned.add('swift');
    if (championMega && !lines.some((line) => MEGA_P1.test(line))) earned.add('megaBreaker');
    return SEALS.filter((id) => earned.has(id));
};

/**
 * The profile's tally after a win: `{ flawless: 3, swift: 1 }`, only known ids,
 * only whole counts — whatever the stored map held.
 */
export const nextSealCounts = (prev, seals) => {
    const next = {};
    for (const id of SEALS) {
        const count = Number.isInteger(prev?.[id]) && prev[id] > 0 ? prev[id] : 0;
        const total = count + (seals.includes(id) ? 1 : 0);
        if (total > 0) next[id] = total;
    }
    return next;
};
