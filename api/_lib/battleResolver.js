import { Dex, Teams, BattleStreams } from '@pkmn/sim';
import './simRules.js';

/**
 * The turn resolver — the authority on what happens in a battle.
 *
 * Deliberately outside `src/`: `@pkmn/sim` is ~1 MB gzipped and must never reach
 * the browser. Vite only compiles `src/`, and Vercel bundles `api/` separately,
 * so this module ships to the serverless function alone.
 *
 * ## Why it replays from scratch every time
 *
 * The sim is deterministic: the same seed plus the same sequence of choices
 * produces byte-identical protocol output (verified by sha1 over independent
 * runs). So the *only* state that has to be persisted is the seed and the list of
 * choices — no serialized battle object, nothing version-fragile. Every call
 * rebuilds the battle from turn zero and replays.
 *
 * That is O(turns) per resolve, which for a battle of at most a few dozen turns
 * is milliseconds, and it buys three things worth far more than the cycles:
 * replays and spectating for free, no state-migration problem when the engine is
 * upgraded, and an audit trail where any party can recompute the same result.
 *
 * ## Why the per-side streams matter
 *
 * `getPlayerStreams` yields separate `p1` / `p2` / `omniscient` views. A player's
 * stream contains their own sets in full and the opponent's only as it becomes
 * public in-game — exactly how Showdown prevents set-sniffing. Verified: with p1
 * holding Choice Specs and p2 holding Light Ball, p1's stream never contains
 * "Light Ball". This is the entire reason turn resolution is server-side.
 */

/** How long to let the sim settle between writes. */
const DRAIN_MS = 5;

/** Hard ceiling on waiting for the streams to close — a hang guard, not a timing
 *  assumption. Normal completion is a couple of milliseconds. */
const MAX_DRAIN_MS = 2000;

const drain = () => new Promise((resolve) => setTimeout(resolve, DRAIN_MS));

/** A history line the resolver will feed the sim: a side, a space, one line of choice. */
const SIDE_CHOICE_LINE = /^>p[12] [^\r\n]+$/;

/**
 * A seed the sim accepts: four 16-bit integers.
 *
 * Takes the randomness from the caller so this module stays pure and testable —
 * the endpoint passes `crypto.randomInt`, tests pass a fixed generator.
 */
export const makeSeed = (randomInt) => [0, 1, 2, 3].map(() => randomInt(0x10000));

export class BattleResolveError extends Error {
    constructor(message, code) {
        super(message);
        this.name = 'BattleResolveError';
        this.code = code;
    }
}

/**
 * A set as a battle starts it. A battle-only forme saved as the species
 * (`Charizard-Mega-X`, `Darmanitan-Zen`) goes out as the Pokémon it comes from,
 * as Showdown's validator does — no validator runs here. Without this a Mega
 * would start the battle Mega Evolved and never Mega Evolve; with it, it does
 * so in battle.
 *
 * A Mega forme goes out **holding its stone** (2026-11-12), whatever the set
 * said: the trainer put a Mega on the team, and a set saved without the stone
 * (the builder used to add a Mega with no item) fought as its base to the end.
 * Mega Rayquaza has no stone — it needs Dragon Ascent, which is the set's own.
 *
 * @returns {boolean} whether the set changed
 */
export const toStartingForme = (set) => {
    const species = Dex.species.get(set?.species);
    if (!species.exists || typeof species.battleOnly !== 'string') return false;
    if (species.isMega && species.requiredItem) set.item = species.requiredItem;
    set.species = species.battleOnly;
    return true;
};

/** A team's text with every set in its starting forme (unchanged if none needed it, or it doesn't parse). */
export const startingFormes = (showdownText) => {
    let sets;
    try {
        sets = Teams.import(showdownText || '');
    } catch {
        return showdownText;
    }
    if (!sets?.length) return showdownText;
    const changed = sets.map(toStartingForme).some(Boolean);
    return changed ? Teams.export(sets) : showdownText;
};

/** Showdown import text → packed team. Throws with a usable message if invalid. */
export const packTeam = (showdownText, label) => {
    let parsed;
    try {
        parsed = Teams.import(showdownText || '');
    } catch (err) {
        throw new BattleResolveError(`${label}'s team could not be parsed: ${err.message}`, 'badTeam');
    }
    if (!parsed || parsed.length === 0) {
        throw new BattleResolveError(`${label}'s team is empty.`, 'badTeam');
    }
    // A Pokémon with no moves can only Struggle — the client blocks this, but the
    // resolver is the authority and must not take its word for it.
    const moveless = parsed.find((mon) => !mon.moves || mon.moves.length === 0);
    if (moveless) {
        throw new BattleResolveError(`${label}'s ${moveless.species} has no moves.`, 'badTeam');
    }
    return Teams.pack(parsed);
};

/**
 * Replay a battle from its stored seed and choice history.
 *
 * @param {object}   input
 * @param {string}   input.format         e.g. 'gen9customgame'
 * @param {number[]} input.seed           the four-integer sim seed
 * @param {object}   input.teams          { p1: showdownText, p2: showdownText }
 * @param {object}   input.names          { p1, p2 } display names
 * @param {string[]} input.choices        flat history, e.g. ['>p1 team 1', '>p2 team 1', …]
 * @returns {Promise<{log: {p1: string[], p2: string[], omniscient: string[]}, turn: number, ended: boolean, winner: string|null, awaiting: {p1: boolean, p2: boolean}}>}
 */
export const replayBattle = async ({ format, seed, teams, names = {}, choices = [] }) => {
    if (!Array.isArray(seed) || seed.length !== 4) {
        throw new BattleResolveError('A battle needs a four-part seed.', 'badSeed');
    }

    const p1Team = packTeam(teams?.p1, names.p1 || 'Player 1');
    const p2Team = packTeam(teams?.p2, names.p2 || 'Player 2');

    const streams = BattleStreams.getPlayerStreams(new BattleStreams.BattleStream());
    const collected = { p1: [], p2: [], omniscient: [] };

    // Read all three views concurrently. Each `for await` ends when the stream
    // closes, so these settle on their own once the battle finishes.
    const readers = ['p1', 'p2', 'omniscient'].map(async (who) => {
        try {
            for await (const chunk of streams[who]) {
                if (chunk) collected[who].push(chunk);
            }
        } catch (err) {
            console.error(`Error reading ${who} stream:`, err);
        }
    });

    // Every write is awaited. `ObjectReadWriteStream.write`/`writeEnd` return
    // promises, and `getPlayerStreams` throws away the inner one it gets from the
    // BattleStream (`void stream.write(data)`) — so a rejection here has no
    // handler anywhere up the chain, and an unhandled rejection kills the whole
    // function process rather than this request. See ./runtimeGuards.js.
    let writeError = null;
    try {
        await streams.omniscient.write([
            `>start ${JSON.stringify({ formatid: format, seed })}`,
            `>player p1 ${JSON.stringify({ name: names.p1 || 'Player 1', team: p1Team })}`,
            `>player p2 ${JSON.stringify({ name: names.p2 || 'Player 2', team: p2Team })}`,
        ].join('\n'));
        await drain();

        // Feed the history back in, one line at a time, letting the sim settle
        // between each so ordering matches a live game.
        for (const choice of choices) {
            // One side's choice, one line. The stream splits on newlines and runs
            // `>forcewin`, `>eval` and friends as commands (wounds.md,
            // 2026-12-19); the endpoint checks the grammar, and this keeps a
            // stored history from ever carrying a second command.
            if (!choice || typeof choice !== 'string' || !SIDE_CHOICE_LINE.test(choice)) continue;
            await streams.omniscient.write(choice);
            await drain();
        }
    } catch (err) {
        console.error('Error writing to battle simulator stream:', err);
        writeError = err;
    }

    // Closing the input ends the streams, which ends the readers — so it has to
    // happen even when a write failed, or the readers below never finish and
    // this sits until the platform's own timeout kills it.
    try {
        await streams.omniscient.writeEnd();
    } catch (err) {
        console.error('Error closing the battle simulator stream:', err);
    }

    if (writeError) {
        throw new BattleResolveError(`Battle simulator error: ${writeError.message}`, 'simError');
    }

    let guard = null;
    try {
        await Promise.race([
            Promise.all(readers).catch((err) => console.error('Stream readers error:', err)),
            new Promise((resolve) => { guard = setTimeout(resolve, MAX_DRAIN_MS); }),
        ]);
    } finally {
        // Leaving this pending keeps the event loop alive for two seconds after
        // the response, delaying the freeze and billing for the wait.
        if (guard) clearTimeout(guard);
    }

    const lines = (who) => collected[who].join('\n').split('\n').filter(Boolean);
    const omniscient = lines('omniscient');
    const p1 = lines('p1');
    const p2 = lines('p2');

    const state = readBattleState(omniscient);
    return {
        log: { p1, p2, omniscient },
        ...state,
        awaiting: state.ended
            ? { p1: false, p2: false }
            : { p1: owesChoice(p1), p2: owesChoice(p2) },
    };
};

/**
 * Does this side still owe a choice?
 *
 * Read from the side's own last `|request|`, which is the sim telling that player
 * what it wants. A request carrying `"wait":true` means "the other player is
 * deciding, sit tight"; anything else is a live prompt. Deriving it from the
 * protocol rather than tracking it separately keeps one source of truth.
 */
export const owesChoice = (sideLines = []) => {
    const requests = sideLines.filter((line) => line.startsWith('|request|'));
    if (requests.length === 0) return false;
    const last = requests[requests.length - 1].slice('|request|'.length);
    if (!last.trim()) return false;
    try {
        const payload = JSON.parse(last);
        if (payload.wait) return false;
        return Boolean(payload.teamPreview || payload.active || payload.forceSwitch);
    } catch {
        // An unparseable request is not something to guess about — treat it as
        // "no prompt" so a malformed line can't wedge the battle waiting forever.
        return false;
    }
};

/**
 * Derive the battle's position from its protocol log.
 *
 * The protocol is the source of truth here rather than any parallel bookkeeping —
 * two sources for one fact is how they drift apart.
 */
export const readBattleState = (omniscientLines = []) => {
    let turn = 0;
    let winner = null;
    let ended = false;

    for (const line of omniscientLines) {
        if (line.startsWith('|turn|')) {
            const parsed = Number.parseInt(line.slice('|turn|'.length), 10);
            if (Number.isInteger(parsed)) turn = parsed;
        } else if (line.startsWith('|win|')) {
            winner = line.slice('|win|'.length).trim();
            ended = true;
        } else if (line === '|tie' || line.startsWith('|tie|')) {
            // Exact match on purpose: `|tie` is a prefix of `|tier|`, the line
            // that names the format. `startsWith('|tie')` marks every battle as
            // finished before it begins.
            ended = true;
        }
    }

    return { turn, ended, winner };
};

/**
 * Append a turn's choices and replay.
 *
 * The choices arrive as `{ p1: 'move 1', p2: 'switch 2' }` and become protocol
 * lines. Both sides are appended together because a turn only resolves once both
 * have chosen — which is precisely what makes the battle atemporal.
 */
export const resolveTurn = async ({ format, seed, teams, names, choices = [], nextChoices }) => {
    const appended = [...choices];
    if (nextChoices?.p1) appended.push(`>p1 ${nextChoices.p1}`);
    if (nextChoices?.p2) appended.push(`>p2 ${nextChoices.p2}`);
    return replayBattle({ format, seed, teams, names, choices: appended });
};
