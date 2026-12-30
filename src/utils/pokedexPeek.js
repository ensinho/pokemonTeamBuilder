/**
 * The address of the desktop Pokédex's quick-peek card: `/pokedex?peek=charizard`
 * (2026-12-30). The card is a place, so Back closes it, Forward reopens it and
 * its link can be sent. (`?pokemon=` is an older link with another meaning: it
 * redirects to the full page.)
 *
 * Pure: the router lives in `hooks/usePokedexPeek.js`.
 */
export const PEEK_PARAM = 'peek';

/** The index entry an address names, by name or by dex id; null when none does. */
export function findPeek(list, key) {
    const wanted = String(key || '').trim().toLowerCase();
    if (!wanted || !Array.isArray(list)) return null;
    return list.find((entry) => entry.name === wanted) || list.find((entry) => String(entry.id) === wanted) || null;
}

/** An app path without its open card: the list under it, filters kept. */
export function withoutPeek(path = '') {
    const [pathname, query = ''] = path.split('?');
    const params = new URLSearchParams(query);
    if (!params.has(PEEK_PARAM)) return path;
    params.delete(PEEK_PARAM);
    const rest = params.toString();
    return rest ? `${pathname}?${rest}` : pathname;
}
