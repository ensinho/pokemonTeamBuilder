import { withoutPeek } from './pokedexPeek';

/**
 * The trail: which screen each history entry holds, and how far down it was.
 *
 * The browser knows *that* there is a previous entry, not what it is, so every
 * "back" used to be reconstructed by hand: links stamped where they came from
 * in `location.state`, a tab change dropped the stamp, and the button walked
 * *forward* to the previous page, after which the browser's own Back reopened
 * the page just left. The trail records entries as the router commits them,
 * keyed by the router's own position in the history stack
 * (`history.state.idx`), so back is always the real back and its label is the
 * place it lands on (docs/modules/navigation.md).
 *
 * Pure: storage, the scroller and the router live in `hooks/useNavTrail.js`.
 */

/** Entries kept. Older ones are forgotten; Back still works, without a name. */
export const MAX_TRAIL = 60;

const isEntry = (entry) => Boolean(entry) && typeof entry.path === 'string' && entry.path.startsWith('/');
const cleanY = (y) => (Number.isFinite(y) && y > 0 ? Math.round(y) : 0);
export const pathnameOf = (path = '') => path.split(/[?#]/)[0] || '/';

/** A stored trail (sessionStorage) that can be trusted: `{ [index]: { path, y } }`. */
export function normalizeTrail(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (const [key, entry] of Object.entries(raw)) {
        const index = Number(key);
        if (Number.isInteger(index) && index >= 0 && isEntry(entry)) out[index] = { path: entry.path, y: cleanY(entry.y) };
    }
    return out;
}

/**
 * The trail after the router lands on `path` at `index`.
 *
 * PUSH starts a new entry at the top and drops what was ahead of it, exactly
 * as the browser does. REPLACE keeps the offset while the page is the same one
 * (a filter written to the query). POP keeps what the entry remembered.
 */
export function visit(trail, { index, path, action }) {
    const known = trail[index];
    const samePage = isEntry(known) && pathnameOf(known.path) === pathnameOf(path);
    const next = {};
    for (const [key, entry] of Object.entries(trail)) {
        const i = Number(key);
        if (i <= index - MAX_TRAIL) continue;
        if (action === 'PUSH' && i > index) continue;
        next[i] = entry;
    }
    next[index] = { path, y: action !== 'PUSH' && samePage ? known.y : 0 };
    return next;
}

/**
 * Where Back goes from `index`: `{ steps, path }`, `steps` negative as
 * `navigate()` takes it. `within` names a run of pages that count as one place
 * (`/pokemon/`): stepping through an evolution line and pressing back leaves
 * the line, it does not walk it in reverse. An entry the trail forgot still
 * goes back one, with no path to name. Null when this visit began here.
 */
export function backStep(trail, index, within = '') {
    if (index <= 0) return null;
    let i = index - 1;
    if (within) {
        while (i > 0 && trail[i]?.path.startsWith(within)) i -= 1;
        // The whole visit is inside the run (a shared link, then its evolutions).
        if (trail[i]?.path.startsWith(within)) return null;
    }
    return { steps: i - index, path: trail[i]?.path || '' };
}

export function withOffset(trail, index, y) {
    const entry = trail[index];
    if (!entry || entry.y === cleanY(y)) return trail;
    return { ...trail, [index]: { ...entry, y: cleanY(y) } };
}

// Lists a trainer narrows and comes back to: the menu returns to them with the
// filters they left. Pages whose query is a one-off instruction (a shared
// result, a compose request, today's quiz) are not here on purpose.
const RESUMABLE = new Set([
    '/pokedex', '/meta', '/best-teams', '/tournaments', '/moves', '/abilities', '/items',
    '/types', '/gyms', '/favorites', '/speed-tiers', '/guides',
]);

/** Where a menu entry goes: the place as it was left, or its clean address.
 *  A card left open over the list is a step of that visit, not the place. */
export function resumeTarget(places, to) {
    const place = places?.[to];
    if (!place) return { path: to, y: 0 };
    return { path: RESUMABLE.has(to) ? withoutPeek(place.path) : to, y: cleanY(place.y) };
}
