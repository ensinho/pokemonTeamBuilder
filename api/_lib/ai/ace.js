import { Dex } from '@pkmn/sim';

/**
 * Is this the champion's ace? Compared by **base form**, because a Mega
 * renames it: measured 2026-12-19 on @pkmn/sim 0.10.11, after `-mega` both
 * `mon.species.name` and `mon.baseSpecies.name` read `Metagross-Mega`; only the
 * string `mon.species.baseSpecies` stays `Metagross`. Compared by name, the
 * Mega of the day stopped being the ace the moment it evolved — free to switch
 * out, no longer kept for last.
 */
const baseIdCache = new Map();
const baseIdOf = (name) => {
    if (!baseIdCache.has(name)) {
        const species = Dex.species.get(name);
        baseIdCache.set(name, Dex.toID(species.exists ? species.baseSpecies : name));
    }
    return baseIdCache.get(name);
};

export const isAce = (mon, personality) => Boolean(mon?.species && personality?.aceSpecies)
    && Dex.toID(mon.species.baseSpecies || mon.species.name) === baseIdOf(personality.aceSpecies);
