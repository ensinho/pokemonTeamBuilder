/**
 * Fixed rules of the Champion Challenge. Zero imports, so anything may read
 * them — including the endpoint's static import graph.
 */

/**
 * The battle format, chosen for what it does *at battle time* — no team
 * validator ever runs (the challenge checks teams itself, `validateTeam.js`):
 *
 *  - **`gen9anythinggoes`, not `gen9customgame`.** Custom Game is a debug format:
 *    it reports every Pokémon's *exact* HP to both sides (`reportExactHP`), so the
 *    player would read Cynthia's HP to the point and Cynthia the player's, which
 *    is enough to infer EV spreads. Anything Goes carries HP Percentage Mod and
 *    no debug flag: each side sees its own HP exactly and the other's in percent,
 *    like the DS did. Its other rules (Obtainable, EV limits) are validator-only.
 *  - **`!Team Preview`.** Preview prints both teams (`|poke|`) before the lead —
 *    which would reveal the wildcard the Pokétch keeps as "?" until it comes out.
 *    The lead is slot 1 on both sides, as in the games.
 *  - **Tera and Z-Moves for the player** (2026-11-09; Terastal Clause until
 *    then). The champion never uses either (`ai/options.js`). Runs keep the
 *    format they were created with, so older runs still replay.
 *  - **Quick Thaw Mod** (2026-11-11): a frozen Pokémon thaws 1 time in 3, not
 *    1 in 5 — our own rule, registered by `../simRules.js`, which every module
 *    that builds a battle imports. Older runs keep the format without it.
 *  - **Multi Mega Mod** (2026-11-12): every Pokémon holding its stone may Mega
 *    Evolve, not one a battle — a team built with two Megas plays with both
 *    (`../simRules.js`; the champion's side too, PvP not). Older runs keep the
 *    format without it.
 *  - **Sleep Clause Mod** acts in battle. Species, OHKO and Evasion Moves clauses
 *    are validator rules, so `validateTeam` enforces them instead.
 */
export const FORMAT = 'gen9anythinggoes@@@!Team Preview,Sleep Clause Mod,Quick Thaw Mod,Multi Mega Mod';

/**
 * The champions in a double battle (2026-12-19, F4): two out on each side.
 * There is no Anything Goes for doubles; Doubles Ubers is the one with no
 * species bans, and everything else is the singles suffix — HP shown in
 * percent across the field (measured), no Team Preview, Quick Thaw, and the
 * Multi Mega Mod (the champion's Mega and the player's two). A run replays
 * under the format it was created with (`secret.format`).
 */
export const DOUBLES_FORMAT = 'gen9doublesubers@@@!Team Preview,Sleep Clause Mod,Quick Thaw Mod,Multi Mega Mod';

/** A run's game type: `singles` (the default, and every run from before) or `doubles`. */
export const GAME_TYPES = ['singles', 'doubles'];
export const gameTypeOf = (value) => (value === 'doubles' ? 'doubles' : 'singles');
export const formatFor = (gameType) => (gameType === 'doubles' ? DOUBLES_FORMAT : FORMAT);

/** Everyone plays at 50, Cynthia included — Battle Tower rules. */
export const LEVEL = 50;

/** Recorded on every run: a replay is only valid on the engine that made it. */
export const ENGINE_VERSION = 'pkmn-sim@0.10.11';

/** OHKO Clause + Evasion Moves Clause, by move id. */
export const BANNED_MOVES = ['fissure', 'guillotine', 'horndrill', 'sheercold', 'doubleteam', 'minimize'];

/** A Showdown team text this long is not a six-Pokémon team. */
export const MAX_TEAM_TEXT = 8 * 1024;

/** Display names are protocol text (`|player|p1|…`); keep them short and plain. */
export const MAX_NAME_LENGTH = 20;

/** The one choice grammar the endpoint accepts before it reaches the sim. */
// `move N mega` — a Pokémon holding its Mega Stone Mega Evolves as it moves;
// `terastallize` and `zmove` the same way (2026-11-09). The sim refuses one
// the Pokémon cannot use.
export const CHOICE_PATTERN = /^(move [1-4]( mega| terastallize| zmove)?|switch [1-6]|default)$/;

/**
 * A double battle's line (F4): one action per position, joined by a comma.
 * The target comes before the gimmick (`move 1 2 mega`), as the sim reads it;
 * `pass` answers for a position with nothing to do. One line, never a second
 * command (the PvP lesson, docs/wounds.md 2026-12-19).
 */
const DOUBLES_ACTION = 'move [1-4](?: -?[12])?(?: mega| terastallize| zmove)?|switch [1-6]|pass|default';
export const DOUBLES_CHOICE_PATTERN = new RegExp(`^(?:${DOUBLES_ACTION})(?:, ?(?:${DOUBLES_ACTION}))?$`);

/**
 * Champions the engine knows (premise A5): the engine is generic by
 * `championId`, so another one is data, not code. Cynthia's documents keep
 * their original ids; every other champion's carry `_{id}` (runs.js).
 *
 * Each rotates the same way (rotation.js). The ace changes by day for a
 * champion with several (`rotation.aceFor` — Blue's starters), so the ace is
 * read from the day's lineup, not from here.
 */
export const CHAMPIONS = {
    cynthia: { name: 'Cynthia', trainerSprite: 'cynthia-gen4' },
    blue: { name: 'Blue', trainerSprite: 'blue' },
    // Steven's sixth is the Mega of the day (`megaPool.js`): `ace: 'mega'`
    // makes the rotation draw it instead of reading a `core` pool entry.
    steven: { name: 'Steven', trainerSprite: 'steven', ace: 'mega' },
};

export const DEFAULT_CHAMPION = 'cynthia';
export const CHAMPION_IDS = Object.keys(CHAMPIONS);

/**
 * Weekday (0 = Sunday) → difficulty: Mon/Tue DP, Wed/Thu Platinum, Fri/Sat
 * Rematch, Sun World. Here, not in rotation.js, because the Mega of the day
 * (`megaPool.js`) counts its own days by it too.
 */
export const DIFFICULTY_BY_WEEKDAY = ['world', 'dp', 'dp', 'platinum', 'platinum', 'rematch', 'rematch'];
