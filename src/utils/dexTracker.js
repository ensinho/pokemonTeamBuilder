/**
 * Per-game Pokédex Seen / Caught tracker (2026-12-01).
 *
 * Pure domain rules: each game (e.g. `ruby-sapphire-emerald`, `firered-leafgreen`,
 * `scarlet-violet`) and the National Dex (`national`) maintain completely
 * independent `seen` and `caught` sets. Marking a Pokémon as caught also counts
 * it as seen, matching the mainline games.
 */

export const DEX_TRACKER_STORAGE_KEY = 'ptb:dexTracker:v1';
export const DEX_TRACKER_VERSION = 1;
export const NATIONAL_DEX_KEY = 'national';

const isValidId = (id) => Number.isInteger(id) && id > 0 && id < 100000;

export const dexKeyForGame = (selectedGame) => {
    const clean = typeof selectedGame === 'string' ? selectedGame.trim() : '';
    return clean && clean !== 'all' ? clean : NATIONAL_DEX_KEY;
};

const cleanIdList = (raw) => {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const out = [];
    for (const item of raw) {
        const id = Number(item);
        if (isValidId(id) && !seen.has(id)) {
            seen.add(id);
            out.push(id);
        }
    }
    return out.sort((a, b) => a - b);
};

export function normalizeGameEntry(raw) {
    if (!raw || typeof raw !== 'object') {
        return { seen: [], caught: [], updatedAt: 0 };
    }
    const caught = cleanIdList(raw.caught);
    // Every caught Pokémon is implicitly seen.
    const seen = cleanIdList([...(Array.isArray(raw.seen) ? raw.seen : []), ...caught]);
    const updatedAt = Number.isFinite(raw.updatedAt) && raw.updatedAt > 0 ? raw.updatedAt : 0;
    return { seen, caught, updatedAt };
}

export function normalizeDexTracker(raw) {
    const games = {};
    if (raw && typeof raw === 'object' && raw.games && typeof raw.games === 'object') {
        for (const [key, entry] of Object.entries(raw.games)) {
            if (!key || typeof key !== 'string' || key.length > 64) continue;
            const clean = normalizeGameEntry(entry);
            if (clean.seen.length > 0 || clean.caught.length > 0 || clean.updatedAt > 0) {
                games[key] = clean;
            }
        }
    }
    return { v: DEX_TRACKER_VERSION, games };
}

export function mergeDexTrackers(local, remote) {
    const here = normalizeDexTracker(local);
    const there = normalizeDexTracker(remote);
    const games = { ...here.games };
    for (const [key, entry] of Object.entries(there.games)) {
        const cur = games[key];
        if (!cur || entry.updatedAt > cur.updatedAt) {
            games[key] = entry;
        }
    }
    return { v: DEX_TRACKER_VERSION, games };
}

export function sameDexTrackers(a, b) {
    return JSON.stringify(normalizeDexTracker(a).games) === JSON.stringify(normalizeDexTracker(b).games);
}

/** Status of a Pokémon in a given game's Pokédex: 'none' | 'seen' | 'caught'. */
export function getDexStatus(store, gameKey, pokemonId) {
    const id = Number(pokemonId);
    const entry = store?.games?.[dexKeyForGame(gameKey)];
    if (!entry || !isValidId(id)) return 'none';
    if (entry.caught.includes(id)) return 'caught';
    if (entry.seen.includes(id)) return 'seen';
    return 'none';
}

/** Explicitly set a Pokémon's status ('none' | 'seen' | 'caught') in one game. */
export function setDexStatus(store, gameKey, pokemonId, nextStatus, now = Date.now()) {
    const clean = normalizeDexTracker(store);
    const key = dexKeyForGame(gameKey);
    const id = Number(pokemonId);
    if (!isValidId(id)) return clean;

    const current = clean.games[key] || { seen: [], caught: [], updatedAt: 0 };
    const seenSet = new Set(current.seen);
    const caughtSet = new Set(current.caught);

    if (nextStatus === 'caught') {
        seenSet.add(id);
        caughtSet.add(id);
    } else if (nextStatus === 'seen') {
        seenSet.add(id);
        caughtSet.delete(id);
    } else {
        seenSet.delete(id);
        caughtSet.delete(id);
    }

    return {
        ...clean,
        games: {
            ...clean.games,
            [key]: {
                seen: Array.from(seenSet).sort((a, b) => a - b),
                caught: Array.from(caughtSet).sort((a, b) => a - b),
                updatedAt: now,
            },
        },
    };
}

/** Cycle status on 1 tap: none -> seen -> caught -> none. */
export function cycleDexStatus(store, gameKey, pokemonId, now = Date.now()) {
    const current = getDexStatus(store, gameKey, pokemonId);
    const next = current === 'none' ? 'seen' : current === 'seen' ? 'caught' : 'none';
    return setDexStatus(store, gameKey, pokemonId, next, now);
}

/**
 * Count progress for one game's Pokédex against its roster (`allowedIds`).
 * `allowedIds` may be a Set or Array of ids; if omitted, counts all tracked entries.
 */
export function countDexProgress(store, gameKey, allowedIds = null) {
    const key = dexKeyForGame(gameKey);
    const entry = store?.games?.[key] || { seen: [], caught: [] };
    const allowed = allowedIds instanceof Set
        ? allowedIds
        : Array.isArray(allowedIds)
            ? new Set(allowedIds)
            : null;

    const total = allowed ? allowed.size : 0;
    const caught = allowed
        ? entry.caught.filter((id) => allowed.has(id)).length
        : entry.caught.length;
    const seen = allowed
        ? entry.seen.filter((id) => allowed.has(id)).length
        : entry.seen.length;

    const caughtPct = total > 0 ? Math.min(100, Math.round((caught / total) * 100)) : 0;
    const seenPct = total > 0 ? Math.min(100, Math.round((seen / total) * 100)) : 0;

    return { caught, seen, total, caughtPct, seenPct };
}

/** Whether a Pokémon's status matches a tracker filter ('all' | 'caught' | 'seen' | 'missing'). */
export function matchesDexFilter(status, filter) {
    if (!filter || filter === 'all') return true;
    if (filter === 'caught') return status === 'caught';
    if (filter === 'seen') return status === 'seen' || status === 'caught';
    if (filter === 'missing') return status !== 'caught';
    return true;
}
