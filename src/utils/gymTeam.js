/**
 * A gym leader's roster as a team the builder can open (`importTeam`).
 *
 * "Use team" used to add the leader's Pokémon one by one to whatever was in the
 * builder and stay on the Gyms page: nothing visible happened, a builder that
 * already held a team got a mix of the two (or a "team is full" toast), and the
 * moves, items, abilities and levels the page had just shown were dropped.
 *
 * Members go out in the *stored* shape (a `customization` object), not as
 * Showdown sets: a gym names a form by its display name ("Hisuian Sneasel"),
 * which is not a species Showdown knows, so nothing here may become a
 * `showdownName`. The id is the index entry's own, so a form keeps its types.
 *
 * Pure: `resolve` is the page's name → index entry lookup.
 */

import { toSlug } from './teamImport';

const slugify = (name = '') => name.toLowerCase().trim().replace(/[.'’:]/g, '').replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

/**
 * A leader's id within its game. Not the order alone: Sword and Shield share
 * one (Bea and Allister are both the fourth).
 */
export const leaderKey = (leader) => `${leader.order}-${slugify(leader.name)}`;

/**
 * The page's name → index entry lookup, for one loaded Pokédex index.
 * @param {Array} pokemonIndex  pokemon-index.json's entries
 * @returns {(name: string) => object|null}
 */
export const gymResolver = (pokemonIndex = []) => {
    const bySlug = new Map();
    // Forms carry display names in the index ("Hisuian Zorua", "Alolan
    // Ninetales"), so they are keyed by their slug as well.
    for (const p of pokemonIndex) {
        bySlug.set(p.name, p);
        if (p.isForm) bySlug.set(slugify(p.name), p);
    }
    // Base species only, for names whose default form carries a suffix in the
    // index (e.g. "Dudunsparce" → "dudunsparce-two-segment").
    const baseSpecies = pokemonIndex.filter((p) => !p.isForm && p.id <= 1025);
    const find = (slug) => bySlug.get(slug)
        || baseSpecies.find((p) => p.name === slug || p.name.startsWith(`${slug}-`))
        || null;
    return (name) => {
        const slug = slugify(name);
        // A hack ROM's own Mega ("Mega Toucannon" in Lazarus) has no entry of
        // its own: it shows as its base species.
        return find(slug) || (slug.startsWith('mega-') ? find(slug.slice(5)) : null);
    };
};

/** The Pokémon a leader actually brings: the fixed ones, then `poolPick` of the random pool. */
export const gymRoster = (leader, limit = 6) => {
    const team = Array.isArray(leader?.team) ? leader.team : [];
    const roster = leader?.poolPick
        ? [...team.filter((mon) => !mon.pool), ...team.filter((mon) => mon.pool).slice(0, leader.poolPick)]
        : team;
    return roster.slice(0, limit);
};

/**
 * @param {object}   leader          a leader from gym-leaders.json
 * @param {Function} resolve         name → Pokémon index entry, or null
 * @param {{ gameLabel?: string, limit?: number }} [options]
 * @returns {{ name: string, pokemons: Array }} `pokemons` is empty when nothing resolved
 */
export const gymTeamForImport = (leader, resolve, { gameLabel = '', limit = 6 } = {}) => {
    const pokemons = [];
    for (const mon of gymRoster(leader, limit)) {
        const entry = resolve?.(mon?.name);
        if (!entry?.id) continue;
        const moves = (Array.isArray(mon.moves) ? mon.moves : [])
            .map((move) => toSlug(typeof move === 'string' ? move : move?.name))
            .filter(Boolean);
        const level = Number(mon.level);
        const customization = { moves: [...new Set(moves)].slice(0, 4) };
        if (mon.item) customization.item = toSlug(mon.item);
        if (mon.ability) customization.ability = toSlug(mon.ability);
        if (Number.isInteger(level) && level > 0 && level <= 100) customization.level = level;
        pokemons.push({ id: entry.id, name: entry.name, types: entry.types, customization });
    }
    const leaderName = String(leader?.name || '').trim();
    return {
        name: [leaderName, gameLabel].filter(Boolean).join(' · '),
        pokemons,
    };
};

/**
 * A leader as the other side of the team comparison: a saved team's shape,
 * with everyone who may show up. A random pool is listed whole, because any of
 * them can be the one the trainer meets.
 */
export const gymRivalTeam = (leader, resolve) => ({
    ...gymTeamForImport({ ...leader, poolPick: null }, resolve, { limit: Infinity }),
    id: `gym-${leader ? leaderKey(leader) : ''}`,
});
