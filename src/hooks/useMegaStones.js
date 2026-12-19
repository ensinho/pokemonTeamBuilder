import { useStaticData } from './useStaticData';

// Loads the baked mega-stone map (public/data/mega-stones.json): stone slug →
// { base, baseId, form, spriteId, types }. Lets the team reflect a Mega form when
// its stone is equipped, so the roster changes dynamically as you build. Every
// sprite on a page calls this; services/staticData.js makes that one request.

const NO_STONES = {};

export function useMegaStones({ enabled = true } = {}) {
    const { data } = useStaticData('mega-stones.json', { enabled });
    return data?.byStone || NO_STONES;
}

/** A stone's name as the map's key: "Charizardite X" → "charizardite-x". */
export const stoneSlug = (name = '') => String(name).toLowerCase().replace(/[.'’:]/g, '').replace(/\s+/g, '-').trim();

/**
 * The Mega form a team member is currently in, or null. A member megas only when
 * the held item is that species' stone (`baseId` must match), so an unrelated
 * stone doesn't transform it.
 */
export function megaFormFor(pokemon, byStone) {
    const item = pokemon?.customization?.item;
    if (!item || !byStone) return null;
    const m = byStone[item];
    return m && m.baseId === pokemon.id ? m : null;
}

// "Tyranitar-Mega" → "Mega Tyranitar"; "Charizard-Mega-Y" → "Mega Charizard Y".
export function megaDisplayName(form = '') {
    const parts = form.split('-');
    const i = parts.indexOf('Mega');
    if (i === -1) return form.replace(/-/g, ' ');
    const suffix = parts.slice(i + 1).join(' ');
    return `Mega ${parts.slice(0, i).join(' ')}${suffix ? ` ${suffix}` : ''}`.trim();
}
