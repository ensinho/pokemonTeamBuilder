/**
 * The Champion Challenge's battle seals on the client (2026-12-19, F2 · B6).
 * The server decides them (api/_lib/challenge/seals.js — keep SEAL_IDS in the
 * same order); this reads what it wrote: a result's `seals` and a public
 * profile's `challengeSeals` tally, cleaned the way publicCard cleans the rest.
 */
export const SEAL_IDS = ['flawless', 'swift', 'megaBreaker'];

/** A result's seals: known ids only, in SEAL_IDS order. */
export const resultSeals = (result) => {
    const earned = new Set(Array.isArray(result?.seals) ? result.seals : []);
    return SEAL_IDS.filter((id) => earned.has(id));
};

/** A profile's tally, `[[id, count]]` for counts above zero, or null when there is none. */
export const sealTally = (map) => {
    if (!map || typeof map !== 'object') return null;
    const rows = SEAL_IDS
        .map((id) => [id, Number.isInteger(map[id]) && map[id] > 0 ? Math.min(map[id], 99999) : 0])
        .filter(([, count]) => count > 0);
    return rows.length ? rows : null;
};
