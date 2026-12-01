/**
 * Pure Pokémon Showdown paste parser.
 *
 * Companion to `showdownExport.js`: turns a Showdown export paste (1–6 sets,
 * optionally preceded by a `=== [format] Team Name ===` header) into set
 * objects that `teamImport.js` (`buildTeamMembers`) and `useActiveTeamStore`
 * (`importTeam`) can load directly into the Team Builder.
 */

import { toSlug } from './teamImport';

const SHOWDOWN_STAT_TO_KEY = {
    hp: 'hp',
    atk: 'attack',
    def: 'defense',
    spa: 'special-attack',
    spd: 'special-defense',
    spe: 'speed',
};

// Reverse aliases for Showdown names whose PokéAPI slug differs.
const SHOWDOWN_SLUG_ALIASES = {
    'basculegion-f': 'basculegion-female',
    'basculegion-m': 'basculegion-male',
    'indeedee-f': 'indeedee-female',
    'indeedee-m': 'indeedee-male',
    'meowstic-f': 'meowstic-female',
    'meowstic-m': 'meowstic-male',
    'meowstic-f-mega': 'meowstic-female-mega',
    'meowstic-m-mega': 'meowstic-male-mega',
    'oinkologne-f': 'oinkologne-female',
    'oinkologne-m': 'oinkologne-male',
    'maushold-four': 'maushold-family-of-four',
    'maushold': 'maushold-family-of-three',
    'minior-meteor': 'minior-red-meteor',
    'raticate-alola-totem': 'raticate-totem-alola',
    'urshifu-rapid-strike': 'urshifu-rapid-strike',
    'urshifu': 'urshifu-single-strike',
    'calyrex-shadow': 'calyrex-shadow',
    'calyrex-ice': 'calyrex-ice',
    'necrozma-dusk-mane': 'necrozma-dusk',
    'necrozma-dawn-wings': 'necrozma-dawn',
    'lycanroc-dusk': 'lycanroc-dusk',
    'lycanroc-midnight': 'lycanroc-midnight',
    'floette-eternal': 'floette',
    'nidoran-f': 'nidoran-f',
    'nidoran-m': 'nidoran-m',
    'tauros-paldea-combat': 'tauros-paldea-combat-breed',
    'tauros-paldea-blaze': 'tauros-paldea-blaze-breed',
    'tauros-paldea-aqua': 'tauros-paldea-aqua-breed',
    'ogerpon-wellspring': 'ogerpon-wellspring-mask',
    'ogerpon-hearthflame': 'ogerpon-hearthflame-mask',
    'ogerpon-cornerstone': 'ogerpon-cornerstone-mask',
    'ursaluna-bloodmoon': 'ursaluna-bloodmoon',
    'farfetchd-galar': 'farfetchd-galar',
    'mr-mime-galar': 'mr-mime-galar',
};

const VALID_NATURES = new Set([
    'hardy', 'lonely', 'brave', 'adamant', 'naughty',
    'bold', 'docile', 'relaxed', 'impish', 'lax',
    'timid', 'hasty', 'serious', 'jolly', 'naive',
    'modest', 'mild', 'quiet', 'bashful', 'rash',
    'calm', 'gentle', 'sassy', 'careful', 'quirky',
]);

const MEGA_SUFFIX = /-mega(-[xyz])?$/;

const parseStatLine = (raw) => {
    const out = {};
    for (const part of String(raw || '').split('/')) {
        const match = part.trim().match(/^(\d+)\s+(hp|atk|def|spa|spd|spe)$/i);
        if (!match) continue;
        const key = SHOWDOWN_STAT_TO_KEY[match[2].toLowerCase()];
        const val = Number.parseInt(match[1], 10);
        if (key && Number.isFinite(val) && val >= 0) out[key] = val;
    }
    return out;
};

/**
 * Parse the header line of a Showdown set:
 *   "Nickname (Species) (M) @ Item"
 *   "Species (F) @ Item"
 *   "Species @ Item"
 *   "Species"
 */
export function parseSetHeader(line) {
    const trimmed = String(line || '').trim();
    if (!trimmed) return null;

    let left = trimmed;
    let item = '';
    const atIndex = trimmed.lastIndexOf(' @ ');
    if (atIndex !== -1) {
        left = trimmed.slice(0, atIndex).trim();
        item = trimmed.slice(atIndex + 3).trim();
    } else if (trimmed.includes('@')) {
        const idx = trimmed.lastIndexOf('@');
        left = trimmed.slice(0, idx).trim();
        item = trimmed.slice(idx + 1).trim();
    }

    // Strip trailing gender marker: (M) or (F)
    left = left.replace(/\s*\(([MF])\)\s*$/i, '').trim();

    // Extract species from `Nickname (Species)` if present
    let species = left;
    let nickname = '';
    const parenMatch = left.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
    if (parenMatch) {
        nickname = parenMatch[1].trim();
        species = parenMatch[2].trim();
    }

    if (!species) return null;
    return { species, nickname, item };
}

/**
 * Build lookup maps over `pokemonIndex` once per parse call.
 */
function buildLookup(pokemonIndex = []) {
    const bySlug = new Map();
    const baseByPrefix = new Map();
    for (const entry of pokemonIndex) {
        if (!entry) continue;
        const apiSlug = toSlug(entry.apiName);
        const nameSlug = toSlug(entry.name);
        if (apiSlug && !bySlug.has(apiSlug)) bySlug.set(apiSlug, entry);
        if (nameSlug && !bySlug.has(nameSlug)) bySlug.set(nameSlug, entry);
        if (!entry.isForm) {
            const firstToken = (apiSlug || nameSlug).split('-')[0];
            if (firstToken && !baseByPrefix.has(firstToken)) baseByPrefix.set(firstToken, entry);
        }
    }
    return { bySlug, baseByPrefix, list: pokemonIndex };
}

/**
 * Match a Showdown species string against the Pokédex index.
 * Returns `{ id, entry, showdownName }` or `null` if unknown.
 */
export function resolveShowdownSpecies(speciesRaw, lookup) {
    const showdownName = String(speciesRaw || '').trim();
    if (!showdownName) return null;

    const rawSlug = toSlug(showdownName);
    if (!rawSlug) return null;
    const aliased = SHOWDOWN_SLUG_ALIASES[rawSlug] || rawSlug;

    // 1. Exact match on apiName or name (handles regional forms like `raichu-alola`, Megas, paradoxes)
    const direct = lookup.bySlug.get(aliased) || lookup.bySlug.get(rawSlug);
    if (direct) {
        return { id: direct.baseId || direct.id, entry: direct, showdownName };
    }

    // 2. Strip Mega suffix (`Charizard-Mega-Y` -> base `charizard`, preserving `showdownName`)
    if (MEGA_SUFFIX.test(aliased)) {
        const baseSlug = aliased.replace(MEGA_SUFFIX, '');
        const baseAliased = SHOWDOWN_SLUG_ALIASES[baseSlug] || baseSlug;
        const baseEntry = lookup.bySlug.get(baseAliased) || lookup.bySlug.get(baseSlug);
        if (baseEntry) {
            return { id: baseEntry.baseId || baseEntry.id, entry: baseEntry, showdownName };
        }
    }

    // 3. Default form prefix match (e.g. `aegislash` -> `aegislash-shield`, `mimikyu` -> `mimikyu-disguised`)
    const prefixMatch = lookup.list.find((entry) => {
        if (entry.isForm) return false;
        const s = toSlug(entry.apiName || entry.name);
        return s.startsWith(`${aliased}-`);
    });
    if (prefixMatch) {
        return { id: prefixMatch.id, entry: prefixMatch, showdownName };
    }

    // 4. Trim trailing form tokens until a known base species matches
    //    (e.g. `Rotom-Wash`, `Ogerpon-Wellspring`, `Tatsugiri-Droopy` -> base id + `showdownName`
    //    so `buildTeamMembers` resolves the exact form detail via `resolveDetailByName`)
    const tokens = aliased.split('-');
    for (let len = tokens.length - 1; len >= 1; len -= 1) {
        const candidate = tokens.slice(0, len).join('-');
        const hit = lookup.bySlug.get(SHOWDOWN_SLUG_ALIASES[candidate] || candidate);
        if (hit) {
            return { id: hit.baseId || hit.id, entry: hit, showdownName };
        }
        const prefixed = lookup.list.find((entry) => !entry.isForm && toSlug(entry.apiName || entry.name).startsWith(`${candidate}-`));
        if (prefixed) {
            return { id: prefixed.id, entry: prefixed, showdownName };
        }
    }

    return null;
}

/**
 * Parse a Pokémon Showdown paste into a team payload compatible with `importTeam`.
 *
 * @param {string} paste
 * @param {Array} pokemonIndex - output of `loadPokemonIndex()`
 * @returns {{ teamName: string, sets: Array, unresolved: Array<string>, totalBlocks: number }}
 */
export function parseShowdownPaste(paste, pokemonIndex = []) {
    const raw = String(paste || '').replace(/\r\n?/g, '\n').trim();
    if (!raw) return { teamName: '', sets: [], unresolved: [], totalBlocks: 0 };

    const lines = raw.split('\n');
    let teamName = '';
    // Optional Showdown export header: `=== [gen9ou] My Team ===`
    const headerMatch = lines[0]?.trim().match(/^===\s*(?:\[[^\]]+\]\s*)?(.+?)\s*===$/);
    if (headerMatch) {
        teamName = headerMatch[1].trim();
        lines.shift();
    }

    const blocks = lines
        .join('\n')
        .split(/\n\s*\n+/)
        .map((block) => block.split('\n').map((l) => l.trim()).filter(Boolean))
        .filter((block) => block.length > 0);

    const lookup = buildLookup(pokemonIndex);
    const sets = [];
    const unresolved = [];

    for (const block of blocks) {
        // Skip stray section banners inside multi-team pastes
        if (/^===.*===$/.test(block[0])) continue;
        const header = parseSetHeader(block[0]);
        if (!header) continue;

        const resolved = resolveShowdownSpecies(header.species, lookup);
        if (!resolved) {
            unresolved.push(header.species);
            continue;
        }

        const set = {
            id: resolved.id,
            name: resolved.showdownName,
            entry: resolved.entry,
            item: header.item,
            ability: '',
            nature: '',
            teraType: '',
            isShiny: false,
            level: 50,
            evs: {},
            ivs: {},
            moves: [],
        };

        for (let i = 1; i < block.length; i += 1) {
            const line = block[i];
            if (/^Ability:/i.test(line)) {
                set.ability = line.slice(line.indexOf(':') + 1).trim();
            } else if (/^Level:/i.test(line)) {
                const lvl = Number.parseInt(line.slice(line.indexOf(':') + 1).trim(), 10);
                if (Number.isInteger(lvl) && lvl >= 1 && lvl <= 100) set.level = lvl;
            } else if (/^Shiny:\s*Yes$/i.test(line)) {
                set.isShiny = true;
            } else if (/^Tera Type:/i.test(line)) {
                set.teraType = line.slice(line.indexOf(':') + 1).trim();
            } else if (/^EVs:/i.test(line)) {
                set.evs = parseStatLine(line.slice(line.indexOf(':') + 1));
            } else if (/^IVs:/i.test(line)) {
                set.ivs = parseStatLine(line.slice(line.indexOf(':') + 1));
            } else if (/^([A-Za-z]+)\s+Nature$/i.test(line)) {
                const nat = line.match(/^([A-Za-z]+)\s+Nature$/i)[1].toLowerCase();
                if (VALID_NATURES.has(nat)) set.nature = nat;
            } else if (/^[-*•]\s*/.test(line)) {
                const moveText = line.replace(/^[-*•]\s*/, '').split('/')[0].trim();
                if (moveText && set.moves.length < 4) set.moves.push(moveText);
            }
        }

        sets.push(set);
        if (sets.length >= 6) break;
    }

    return {
        teamName,
        sets,
        unresolved,
        totalBlocks: sets.length + unresolved.length,
    };
}
