/**
 * Pure helpers for the Champion Challenge screen. Store-free and DOM-free, so
 * they are tested without a browser.
 *
 * Team Preview is off in the challenge (the wildcard must stay a surprise), so
 * the log has no `|poke|` lines: the player's own roster comes from their
 * latest `|request|`, and Cynthia's from the day's public lineup, each slot
 * revealed only once that Pokémon has been sent out.
 */

import { SHOWDOWN_SPRITES_BASE } from './assetHost';

const speciesOf = (details) => String(details || '').split(',')[0].trim();

/** `|-heal|p1: Samurott|80/160|[from] move: Revival Blessing` — a fainted Pokémon brought back. */
const isRevival = (parts) => parts[1] === '-heal' && parts.some((part) => /Revival Blessing/i.test(part));

const lastRequest = (lines) => {
    for (let i = lines.length - 1; i >= 0; i -= 1) {
        if (!lines[i].startsWith('|request|')) continue;
        try {
            return JSON.parse(lines[i].slice('|request|'.length));
        } catch {
            return null;
        }
    }
    return null;
};

/**
 * The player's six, in team order, from their latest request.
 * @returns {Array<{species: string, active: boolean, fainted: boolean, hpPct: number}>}
 */
export const myRoster = (lines = []) => {
    const request = lastRequest(lines);
    return (request?.side?.pokemon || []).map((mon) => {
        const condition = String(mon.condition || '');
        const fainted = condition.endsWith(' fnt') || condition === '0 fnt';
        const [current, max] = condition.split(' ')[0].split('/').map(Number);
        return {
            species: speciesOf(mon.details),
            active: Boolean(mon.active),
            fainted,
            hpPct: fainted ? 0 : max > 0 ? Math.round((100 * current) / max) : 100,
        };
    });
};

/**
 * Cynthia's six in sending order. A slot is `revealed` once its Pokémon has come
 * out; the wildcard (`{wildcard: true}` in the public lineup) takes the species
 * of whichever Pokémon came out that isn't in the lineup.
 *
 * @param {string[]} lines the player's log
 * @param {Array<{species?: string, dexNum?: number, wildcard?: true}>} lineup the day's public lineup
 * @returns {Array<{species: string|null, dexNum: number|null, wildcard: boolean, revealed: boolean, fainted: boolean}>}
 */
export const championRoster = (lines = [], lineup = []) => {
    const seen = new Map(); // nickname → species, in order of appearance
    const fainted = new Set();
    for (const line of lines) {
        const parts = line.split('|');
        if ((parts[1] === 'switch' || parts[1] === 'drag') && parts[2]?.startsWith('p2')) {
            seen.set(parts[2].split(': ')[1], speciesOf(parts[3]));
        } else if (parts[1] === 'faint' && parts[2]?.startsWith('p2')) {
            const species = seen.get(parts[2].split(': ')[1]);
            if (species) fainted.add(species);
        } else if (isRevival(parts) && parts[2]?.startsWith('p2')) {
            fainted.delete(seen.get(parts[2].split(': ')[1]));
        }
    }
    const seenSpecies = new Set(seen.values());
    const known = new Set(lineup.filter((mon) => !mon.wildcard).map((mon) => mon.species));
    const wildcardSpecies = [...seenSpecies].find((species) => !known.has(species)) || null;

    return lineup.map((mon) => {
        const species = mon.wildcard ? wildcardSpecies : mon.species;
        const revealed = Boolean(species && seenSpecies.has(species));
        return {
            species: mon.wildcard && !revealed ? null : species,
            dexNum: mon.dexNum || null,
            wildcard: Boolean(mon.wildcard),
            // The Mega of the day (Steven) is public before the battle: its forme.
            mega: mon.mega || null,
            revealed,
            fainted: revealed && fainted.has(species),
        };
    });
};

/** Milliseconds → `{hours, minutes}` until the next team, never negative. */
export const timeUntil = (targetMs, nowMs = Date.now()) => {
    const left = Math.max(0, (targetMs || 0) - nowMs);
    return { hours: Math.floor(left / 3_600_000), minutes: Math.floor((left % 3_600_000) / 60_000) };
};

/**
 * Which screen to show.
 * @returns {'loading'|'error'|'guest'|'pick'|'battle'|'result'}
 */
export const challengePhase = ({ status, hasLoaded, isAnonymous, run, pickingPractice }) => {
    if (!hasLoaded) return status === 'error' ? 'error' : 'loading';
    if (isAnonymous) return 'guest';
    if (pickingPractice) return 'pick';
    if (!run) return 'pick';
    return run.status === 'active' ? 'battle' : 'result';
};

/** Showdown's trainer sprite — the same host every other trainer sprite in the app uses. */
export const trainerSpriteUrl = (id) => `${SHOWDOWN_SPRITES_BASE}/trainers/${id}.png`;

/** Species of `side` that have fainted in these lines (nicknames resolved). */
export const faintedSpecies = (lines = [], side = 'p1') => {
    const names = new Map();
    const fainted = new Set();
    for (const line of lines) {
        const parts = line.split('|');
        if ((parts[1] === 'switch' || parts[1] === 'drag') && parts[2]?.startsWith(side)) {
            names.set(parts[2].split(': ')[1], speciesOf(parts[3]));
        } else if (parts[1] === 'detailschange' && parts[2]?.startsWith(side)) {
            // A Mega Evolution renames the species from here on, as the request
            // does — and a fainted Mega is renamed back to its base (`[silent]`),
            // so the faint follows the name.
            const nickname = parts[2].split(': ')[1];
            const before = names.get(nickname);
            const after = speciesOf(parts[3]);
            names.set(nickname, after);
            if (fainted.delete(before)) fainted.add(after);
        } else if (parts[1] === 'faint' && parts[2]?.startsWith(side)) {
            const species = names.get(parts[2].split(': ')[1]);
            if (species) fainted.add(species);
        } else if (isRevival(parts) && parts[2]?.startsWith(side)) {
            fainted.delete(names.get(parts[2].split(': ')[1]));
        }
    }
    return fainted;
};

/**
 * How many times each side has sent a Pokémon in — a key that changes per
 * switch-in. Per position too (`p1a`, `p2b`), for the doubles scene, where a
 * switch on one side must not replay the entrance of the one beside it.
 */
export const switchCounts = (lines = []) => {
    const counts = { p1: 0, p2: 0, p1a: 0, p1b: 0, p2a: 0, p2b: 0 };
    for (const line of lines) {
        const match = /^\|(switch|drag|replace)\|(p[12])([ab]?)/.exec(line);
        if (!match) continue;
        counts[match[2]] += 1;
        counts[`${match[2]}${match[3] || 'a'}`] += 1;
    }
    return counts;
};

/** `137/186 par` → 74, `55/100` → 55, `0 fnt` → 0; null when there is no figure. */
const hpPctOf = (condition) => {
    const text = String(condition || '').trim();
    if (!text) return null;
    if (/\bfnt$/.test(text)) return 0;
    const [current, max] = text.split(' ')[0].split('/').map(Number);
    if (!Number.isFinite(current)) return null;
    return Math.max(0, Math.min(100, Math.round(max > 0 ? (100 * current) / max : current)));
};

/**
 * HP % per species of one side, as of these lines — from switches, damage,
 * heals and faints. The desktop rails draw it from the lines the playback has
 * shown, never from the latest request, which already knows how the turn ends.
 * A Pokémon not in the map has not come out yet: it is at full HP.
 * @returns {Map<string, number>}
 */
export const sideHp = (lines = [], side = 'p1') => {
    const names = new Map();
    const hp = new Map();
    for (const line of lines) {
        const parts = line.split('|');
        if (!parts[2]?.startsWith(side)) continue;
        const nickname = parts[2].split(': ')[1];
        const tag = parts[1];
        if (tag === 'switch' || tag === 'drag' || tag === 'replace') names.set(nickname, speciesOf(parts[3]));
        if (tag === 'detailschange') {
            // A Mega Evolution: the same Pokémon under its new species, as the request names it.
            const before = names.get(nickname);
            const after = speciesOf(parts[3]);
            names.set(nickname, after);
            if (before && hp.has(before)) {
                hp.set(after, hp.get(before));
                hp.delete(before);
            }
            continue;
        }
        const species = names.get(nickname);
        if (!species) continue;
        if (tag === 'faint') {
            hp.set(species, 0);
            continue;
        }
        const condition = tag === 'switch' || tag === 'drag' || tag === 'replace' ? parts[4]
            : tag === '-damage' || tag === '-heal' || tag === '-sethp' ? parts[3] : null;
        const pct = hpPctOf(condition);
        if (pct !== null) hp.set(species, pct);
    }
    return hp;
};

/**
 * Both teams for the desktop rails, as of `shown` (the lines the playback has
 * drawn): your six in team order from the latest request in `lines` — order
 * and species give nothing away — with HP and faints from `shown`; her six as
 * the dossier (`championRoster`, or `rosterOf(shown)` for a friend's team),
 * with HP once each is out.
 */
export const railTeams = (lines = [], lineup = [], shown = lines, rosterOf = null) => {
    const myHp = sideHp(shown, 'p1');
    const foeHp = sideHp(shown, 'p2');
    const mine = myRoster(lines).map(({ species }) => {
        const hpPct = myHp.has(species) ? myHp.get(species) : 100;
        return { species, hpPct, fainted: hpPct === 0 };
    });
    const foe = (rosterOf ? rosterOf(shown) : championRoster(shown, lineup)).map((mon) => {
        // Steven's Mega: once it Mega Evolves, its HP lives under the Mega's name (`sideHp`).
        const key = [mon.mega, mon.species].find((name) => name && foeHp.has(name));
        return { ...mon, hpPct: key ? foeHp.get(key) : 100 };
    });
    return { mine, foe };
};

const RANK_BOARDS = ['daily', 'free'];
const RANK_GAME_TYPES = ['singles', 'doubles'];

/**
 * One champion's ranking of one game type. The server keeps a champion's
 * singles boards where clients from before read them, and the doubles ones
 * beside them (`ranksByChampion[id].doubles`, F4).
 */
export const ranksOf = (all, championId, gameType = 'singles') => {
    const ranks = all?.[championId] || null;
    return gameType === 'doubles' ? (ranks?.doubles || null) : ranks;
};

const hasRows = (all, championId, board, gameType = 'singles') => (ranksOf(all, championId, gameType)?.boards?.[board]?.length || 0) > 0;

/**
 * Which ranking the panel opens on (2026-11-05, Enzo: "sempre exibir o rank
 * que tiver gente"): the room's champion on the preferred board if anyone is
 * on it, then that champion's other board, then the other game type's (F4),
 * then the other champions the same way. Nobody anywhere: the room's
 * champion, the preferred board and game type.
 *
 * @param {object|null} all       `ranksByChampion` — `{ [championId]: publicRanks & {doubles?} }`
 * @param {string[]} championIds  every champion, in the room's order
 * @param {string} roomId         the champion the room is about
 * @param {'daily'|'free'} board  the board of today's official run
 * @param {'singles'|'doubles'} gameType  the game type on screen
 * @returns {{ championId: string, board: 'daily'|'free', gameType: 'singles'|'doubles' }}
 */
export const rankingStart = (all, championIds, roomId, board = 'daily', gameType = 'singles') => {
    const boards = [board, ...RANK_BOARDS.filter((b) => b !== board)];
    const types = [gameType, ...RANK_GAME_TYPES.filter((type) => type !== gameType)];
    const champions = [roomId, ...championIds.filter((id) => id !== roomId)];
    for (const championId of champions) {
        for (const type of types) {
            for (const b of boards) if (hasRows(all, championId, b, type)) return { championId, board: b, gameType: type };
        }
    }
    return { championId: roomId, board, gameType };
};

/** The board to show after switching to `championId`: the same one if it has players, else one that does (same game type). */
export const boardAfterSwitch = (all, championId, board, gameType = 'singles') => {
    if (board === 'week') return ranksOf(all, championId, gameType)?.week ? 'week' : 'daily';
    if (hasRows(all, championId, board, gameType)) return board;
    return RANK_BOARDS.find((b) => hasRows(all, championId, b, gameType)) || board;
};

/** A stored official's status, as a cell of the card reads it (an expired run is a loss). */
const cellStatus = (status) => {
    if (status === 'won' || status === 'active') return status;
    if (status === 'lost' || status === 'expired') return 'lost';
    return 'open';
};

/**
 * The ranking's card (F4, the plan's C3: "a cartela 2×2"): one row per game
 * type, one column per board plus the week — each cell one list, so the card
 * is the only filter. A cell carries what the trainer did there (your place,
 * or how your official went today — `officialsByGameType`, the room
 * champion's only) and how many played it.
 *
 * @param {object|null} all  `ranksByChampion`
 * @param {string} championId
 * @param {object|null} officials  `officialsByGameType` when `championId` is the room's, else null
 * @returns {Array<{gameType, cells: Array<{gameType, board, status, place, played, hasRows}>}>}
 */
export const rankingCard = (all, championId, officials = null) => RANK_GAME_TYPES.map((gameType) => {
    const ranks = ranksOf(all, championId, gameType);
    const cells = [...RANK_BOARDS, 'week'].map((board) => {
        if (board === 'week') {
            const week = ranks?.week || null;
            return {
                // The week's document lists its top only: no count of players to show.
                gameType, board, status: week?.mine ? 'won' : 'open', place: week?.mine || null,
                played: null, hasRows: (week?.list?.length || 0) > 0,
            };
        }
        const place = ranks?.mine?.[board] || null;
        const official = officials?.[gameType]?.[board] || null;
        return {
            gameType,
            board,
            status: place ? 'won' : cellStatus(official?.status),
            place,
            played: ranks?.played?.[board] || 0,
            hasRows: (ranks?.boards?.[board]?.length || 0) > 0,
        };
    });
    return { gameType, cells };
});
