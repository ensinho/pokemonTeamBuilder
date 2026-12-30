import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import '../../styles/tools-views.css';
import { resolvePokemonDetail, getMoveDetails } from '../../services/pokemonDataCache';
import { calcDamage, calcStat, getEffectiveMoveType, NATURE_MODIFIERS, natureMultiplier } from '../../utils/damageCalc';
import { useReferenceStore } from '../../store/useReferenceStore';
import { useThemeStore } from '../../store/useThemeStore';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { PokemonPicker } from '../PokemonPicker';
import { SpriteSelect } from '../SpriteSelect';
import { useToastStore } from '../../store/useToastStore';
import { TypeChip } from '../TypeChip';
import { Switch } from '../Switch';
import { getPokemonDisplaySprite } from '../../utils/pokemonSprites';
import { itemSpriteUrl } from '../../utils/itemSuggestions';
import { useBattleItems } from '../../hooks/useBattleItems';
import { useMegaStones } from '../../hooks/useMegaStones';
import { competitivePresetFor } from '../../utils/loadCompetitivePreset';
import { toneInk } from '../../utils/toneInk';

const NATURES = Object.keys(NATURE_MODIFIERS);
const TYPES = [
    'normal', 'fire', 'water', 'grass', 'electric', 'ice', 'fighting', 'poison',
    'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'
];

// Damaging moves that hit all adjacent targets — take the 0.75x spread penalty
// in doubles. Used both when a move is picked and when the meta set is applied.
const SPREAD_MOVES = [
    'earthquake', 'blizzard', 'rock-slide', 'dazzling-gleam', 'hyper-voice',
    'heat-wave', 'make-it-rain', 'muddy-water', 'discharge', 'lava-plume',
    'surf', 'bulldoze', 'eruption', 'water-spout', 'sludge-wave', 'icy-wind',
];

const BATTLE_ABILITIES = [
    { value: '', label: null }, // `damageCalc.noAbility`, in the page's language
    { value: 'sheer-force', label: 'Sheer Force' },
    { value: 'huge-power', label: 'Huge Power' },
    { value: 'pure-power', label: 'Pure Power' },
    { value: 'guts', label: 'Guts' },
    { value: 'technician', label: 'Technician' },
    { value: 'adaptability', label: 'Adaptability' },
    { value: 'strong-jaw', label: 'Strong Jaw' },
    { value: 'sharpness', label: 'Sharpness' },
    { value: 'iron-fist', label: 'Iron Fist' },
    { value: 'tough-claws', label: 'Tough Claws' },
    { value: 'reckless', label: 'Reckless' },
    { value: 'mega-launcher', label: 'Mega Launcher' },
    { value: 'punk-rock', label: 'Punk Rock' },
    { value: 'sand-force', label: 'Sand Force' },
    { value: 'hustle', label: 'Hustle' },
    { value: 'gorilla-tactics', label: 'Gorilla Tactics' },
    { value: 'solar-power', label: 'Solar Power' },
    { value: 'orichalcum-pulse', label: 'Orichalcum Pulse' },
    { value: 'hadron-engine', label: 'Hadron Engine' },
    { value: 'transistor', label: 'Transistor' },
    { value: 'dragons-maw', label: "Dragon's Maw" },
    { value: 'rocky-payload', label: 'Rocky Payload' },
    { value: 'water-bubble', label: 'Water Bubble' },
    { value: 'steely-spirit', label: 'Steely Spirit' },
    { value: 'steelworker', label: 'Steelworker' },
    { value: 'tinted-lens', label: 'Tinted Lens' },
    { value: 'neuroforce', label: 'Neuroforce' },
    { value: 'dark-aura', label: 'Dark Aura' },
    { value: 'fairy-aura', label: 'Fairy Aura' },
    { value: 'aerilate', label: 'Aerilate' },
    { value: 'pixilate', label: 'Pixilate' },
    { value: 'refrigerate', label: 'Refrigerate' },
    { value: 'galvanize', label: 'Galvanize' },
    { value: 'normalize', label: 'Normalize' },
    { value: 'toxic-boost', label: 'Toxic Boost' },
    { value: 'flare-boost', label: 'Flare Boost' },
    { value: 'analytic', label: 'Analytic' },
    { value: 'supreme-overlord', label: 'Supreme Overlord' },
    { value: 'slow-start', label: 'Slow Start' },
    { value: 'defeatist', label: 'Defeatist' },
    { value: 'overgrow', label: 'Overgrow' },
    { value: 'blaze', label: 'Blaze' },
    { value: 'torrent', label: 'Torrent' },
    { value: 'swarm', label: 'Swarm' },
    { value: 'flash-fire', label: 'Flash Fire' },
    { value: 'multiscale', label: 'Multiscale' },
    { value: 'shadow-shield', label: 'Shadow Shield' },
    { value: 'fluffy', label: 'Fluffy' },
    { value: 'ice-scales', label: 'Ice Scales' },
    { value: 'thick-fat', label: 'Thick Fat' },
    { value: 'heatproof', label: 'Heatproof' },
    { value: 'fur-coat', label: 'Fur Coat' },
    { value: 'grass-pelt', label: 'Grass Pelt' },
    { value: 'dry-skin', label: 'Dry Skin' },
    { value: 'marvel-scale', label: 'Marvel Scale' },
    { value: 'solid-rock', label: 'Solid Rock' },
    { value: 'filter', label: 'Filter' },
    { value: 'prism-armor', label: 'Prism Armor' },
    { value: 'purifying-salt', label: 'Purifying Salt' },
    { value: 'bulletproof', label: 'Bulletproof' },
    { value: 'soundproof', label: 'Soundproof' },
    { value: 'wonder-guard', label: 'Wonder Guard' },
    { value: 'levitate', label: 'Levitate' },
    { value: 'earth-eater', label: 'Earth Eater' },
    { value: 'well-baked-body', label: 'Well-Baked Body' },
    { value: 'water-absorb', label: 'Water Absorb' },
    { value: 'volt-absorb', label: 'Volt Absorb' },
    { value: 'lightning-rod', label: 'Lightning Rod' },
    { value: 'motor-drive', label: 'Motor Drive' },
    { value: 'storm-drain', label: 'Storm Drain' },
    { value: 'sap-sipper', label: 'Sap Sipper' },
    { value: 'tablets-of-ruin', label: 'Tablets of Ruin' },
    { value: 'sword-of-ruin', label: 'Sword of Ruin' },
    { value: 'vessel-of-ruin', label: 'Vessel of Ruin' },
    { value: 'beads-of-ruin', label: 'Beads of Ruin' },
];

const STAT_KEYS = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'];
const STAT_LABELS = {
    hp: 'HP',
    attack: 'Atk',
    defense: 'Def',
    'special-attack': 'SpA',
    'special-defense': 'SpD',
    speed: 'Spe'
};
// Per-stat accent (mirrors StatBar / the team editor) so each EV bar reads at a glance.
const STAT_COLOR_VAR = {
    hp: '--stat-hp',
    attack: '--stat-atk',
    defense: '--stat-def',
    'special-attack': '--stat-spa',
    'special-defense': '--stat-spd',
    speed: '--stat-spe',
};

// Labels under `damageCalc.weathers.*` / `damageCalc.terrains.*`.
const WEATHERS = ['none', 'sun', 'rain', 'sand', 'snow'];
const TERRAINS = ['none', 'electric', 'grassy', 'misty', 'psychic'];
const STATUSES = ['healthy', 'burned', 'poisoned', 'paralyzed', 'asleep', 'frozen'];
const ATTACKER_BOOSTS = ['helpingHand', 'battery', 'powerSpot', 'steelySpirit'];
// Move and ability names, which stay in English (see translations: damageCalc).
const DEFENDER_SCREENS = [
    { key: 'reflect', label: 'Reflect' },
    { key: 'lightScreen', label: 'Light Screen' },
    { key: 'auroraVeil', label: 'Aurora Veil' },
    { key: 'friendGuard', label: 'Friend Guard' },
    { key: 'stealthRock', label: 'Stealth Rock' },
];

const capitalize = (s = '') => s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
const prettify = (s = '') => s.replace(/-/g, ' ');

// Nature names stay English, like the builder's; "Neutral" follows the page.
const natureOptions = (neutral) => NATURES.map((n) => {
    const mod = NATURE_MODIFIERS[n];
    const label = mod.plus
        ? `${capitalize(n)} (+${STAT_LABELS[mod.plus]} / −${STAT_LABELS[mod.minus]})`
        : `${capitalize(n)} (${neutral})`;
    return { value: n, label };
}).sort((a, b) => a.label.localeCompare(b.label));

// Compact effectiveness label for a move's roll, e.g. 2 → "2×", 0.25 → "¼×".
const effectivenessLabel = (e, immune) => {
    if (e === 0) return immune;
    if (e === 0.25) return '¼×';
    if (e === 0.5) return '½×';
    if (e === 2) return '2×';
    if (e === 4) return '4×';
    if (e !== 1) return `${e}×`;
    return '';
};

const SESSION_KEY = 'damage-calc-state';

const loadSessionState = () => {
    try {
        const raw = sessionStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

// A number box the user can type into. Clamping on every keystroke fought the
// typing: clearing "100" to type 50 snapped to 1 at the empty box, then to 15,
// then 100. The text is a draft while focused — a draft that already reads as an
// in-range number applies at once, so the result follows the typing — and it is
// clamped on blur or Enter (Escape drops it).
const clampTo = (n, min, max) => Math.max(min, Math.min(max, n));
function useNumberDraft(value, onChange, min, max) {
    const [draft, setDraft] = useState(null);
    const commit = () => {
        if (draft === null) return;
        const n = Number(draft);
        setDraft(null);
        if (draft.trim() === '' || Number.isNaN(n)) return; // empty: keep the last value
        const next = clampTo(Math.round(n), min, max);
        if (next !== value) onChange(next);
    };
    return {
        value: draft ?? String(value),
        onChange: (e) => {
            const raw = e.target.value;
            setDraft(raw);
            const n = Number(raw);
            if (raw.trim() !== '' && Number.isInteger(n) && n >= min && n <= max && n !== value) onChange(n);
        },
        onBlur: commit,
        onKeyDown: (e) => {
            if (e.key === 'Enter') commit();
            else if (e.key === 'Escape') setDraft(null);
        },
    };
}

function NumberDraftInput({ value, onChange, min, max, ...rest }) {
    const draft = useNumberDraft(value, onChange, min, max);
    return <input type="number" inputMode="numeric" min={min} max={max} {...rest} {...draft} />;
}

const NumberCounter = ({ value, onChange, min, max, step = 1, className = '', id, label, decrementLabel, incrementLabel }) => {
    const handleDecrement = () => onChange(Math.max(min, value - step));
    const handleIncrement = () => onChange(Math.min(max, value + step));

    return (
        <div className={`inline-flex items-center bg-bg border border-border rounded-lg overflow-hidden h-8 ${className}`}>
            <button
                type="button"
                onClick={handleDecrement}
                className="px-2.5 h-full text-sm text-muted hover:text-fg hover:bg-surface-raised transition-colors focus:outline-none font-bold"
                disabled={value <= min}
                aria-label={decrementLabel}
            >
                <span aria-hidden="true">−</span>
            </button>
            <NumberDraftInput
                id={id}
                aria-label={label}
                value={value}
                onChange={onChange}
                min={min}
                max={max}
                className="w-10 text-center bg-transparent border-none text-xs font-bold font-mono text-fg focus:outline-none h-full p-0"
                style={{ appearance: 'none', MozAppearance: 'textfield' }}
            />
            <button
                type="button"
                onClick={handleIncrement}
                className="px-2.5 h-full text-sm text-muted hover:text-fg hover:bg-surface-raised transition-colors focus:outline-none font-bold"
                disabled={value >= max}
                aria-label={incrementLabel}
            >
                <span aria-hidden="true">+</span>
            </button>
        </div>
    );
};

const emptyMove = () => ({ name: '', power: 0, type: 'normal', category: 'physical', isSpread: false, isCritical: false });
const emptyMoveset = () => [emptyMove(), emptyMove(), emptyMove(), emptyMove()];
const emptyEvs = () => ({ hp: 0, attack: 0, defense: 0, 'special-attack': 0, 'special-defense': 0, speed: 0 });

// Turn a move detail record into the calculator's move shape.
const moveFromDetails = (details, prevCritical = false) => ({
    name: details.name,
    power: details.power || 0,
    type: details.type || 'normal',
    category: details.damage_class === 'special' ? 'special' : (details.damage_class === 'status' ? 'status' : 'physical'),
    isSpread: SPREAD_MOVES.includes((details.name || '').toLowerCase()),
    isCritical: prevCritical,
});

// Build the attacker/defender payload calcDamage expects from a Pokémon state.
const sideParams = (p) => ({
    baseStats: p.baseStats, types: p.types, evs: p.evs, ivs: p.ivs,
    nature: p.nature, level: p.level, ability: p.ability, item: p.item,
    status: p.status, isTerastallized: p.isTerastallized, teraType: p.teraType,
});

// Damage `move` deals from `atk` to `def`. `fieldObj` supplies weather / terrain /
// side modifiers. Returns null for status or zero-power moves.
// The strongest damaging move in a matchup column (the phone's peek bar).
const bestHit = (matrix) => matrix.reduce((best, entry) => (
    entry.result && (!best || entry.result.maxPct > best.result.maxPct) ? entry : best
), null);

const computeMatchup = (atk, def, move, fieldObj) => {
    if (!atk?.pokemon || !def?.pokemon || !move?.name || !move.power) return null;
    const defenderMaxHP = calcStat({ base: def.baseStats.hp, statKey: 'hp', level: def.level, ev: def.evs.hp, iv: def.ivs.hp });
    const currentHPVal = Math.max(1, Math.round((def.currentHp / 100) * defenderMaxHP));
    return calcDamage({
        level: atk.level,
        movePower: move.power, moveType: move.type, moveCategory: move.category,
        moveName: move.name, isSpread: move.isSpread,
        attacker: sideParams(atk),
        defender: { ...sideParams(def), currentHp: currentHPVal },
        field: fieldObj,
        isCritical: move.isCritical || false,
    });
};

// A copy-paste-ready Showdown-style calc line for one move in one direction.
const matchupSummary = (atk, def, move, r, fieldObj) => {
    if (!r) return '';
    const phys = move.category === 'physical';
    const atkVal = atk.evs[phys ? 'attack' : 'special-attack'] || 0;
    const defVal = def.evs[phys ? 'defense' : 'special-defense'] || 0;
    const atkStat = phys ? 'Atk' : 'SpA';
    const defStat = phys ? 'Def' : 'SpD';
    const sign = (nature, key) => {
        const m = natureMultiplier(nature, key);
        return m > 1 ? '+' : (m < 1 ? '-' : '');
    };
    const weather = fieldObj.weather && fieldObj.weather !== 'none' ? ` in ${capitalize(fieldObj.weather)}` : '';
    const terrain = fieldObj.terrain && fieldObj.terrain !== 'none' ? ` on ${capitalize(fieldObj.terrain)} Terrain` : '';
    return `Lvl ${atk.level} ${capitalize(atk.nature)} ${capitalize(atk.pokemon.name)} ${atkVal}${sign(atk.nature, phys ? 'attack' : 'special-attack')} ${atkStat} ${capitalize(move.name)} vs. ${def.evs.hp || 0} HP / ${defVal}${sign(def.nature, phys ? 'defense' : 'special-defense')} ${defStat} ${capitalize(def.nature)} ${capitalize(def.pokemon.name)}${weather}${terrain}: ${r.minDamage}-${r.maxDamage} (${r.minPct}% - ${r.maxPct}%) -- ${r.koText}`;
};

const initialPokemonState = (isAttacker) => ({
    pokemon: null,
    isMega: false,
    level: 50,
    nature: 'serious',
    types: ['normal'],
    teraType: 'normal',
    isTerastallized: false,
    ability: '',
    abilitiesList: [],
    item: '',
    status: 'healthy',
    ivs: { hp: 31, attack: 31, defense: 31, 'special-attack': 31, 'special-defense': 31, speed: 31 },
    evs: isAttacker
        ? { hp: 0, attack: 252, defense: 0, 'special-attack': 252, 'special-defense': 0, speed: 0 }
        : { hp: 252, attack: 0, defense: 0, 'special-attack': 0, 'special-defense': 0, speed: 0 },
    moves: emptyMoveset(),
    activeMoveIndex: 0,
    currentHp: 100, // percentage
    movesPool: [],
    baseStats: { hp: 100, attack: 100, defense: 100, 'special-attack': 100, 'special-defense': 100, speed: 100 }
});

/**
 * The KO line in the page's language, from the result's numbers (koHits,
 * koGuaranteed, koChance). `koText` is the same in English, kept for the
 * copied calc, which follows Showdown's format.
 */
const koLabel = (r, t) => {
    if (r.koHits === Infinity) return t('damageCalc.ko.none');
    if (r.koHits === 0) return t('damageCalc.ko.hazards');
    if (r.koHits >= 5 && !r.koGuaranteed) return t('damageCalc.ko.worse');
    if (r.koGuaranteed) return t('damageCalc.ko.guaranteed', { n: r.koHits });
    return r.koChance != null
        ? t('damageCalc.ko.possibleChance', { n: r.koHits, chance: r.koChance })
        : t('damageCalc.ko.possible', { n: r.koHits });
};

export function DamageCalculatorView() {
    const { t } = useTranslation();
    const NATURE_OPTIONS = useMemo(() => natureOptions(t('damageCalc.neutral')), [t]);
    useDocumentMeta({
        title: 'Damage Calculator',
        description: 'Calculate exact Pokémon damage ranges for any matchup, factoring stats, items, abilities, weather, and Tera type.',
        path: '/damage-calculator',
    });
    const allPokemons = useReferenceStore((s) => s.pokemonIndex);
    const fetchPokemonIndex = useReferenceStore((s) => s.fetchPokemonIndex);
    const showTeraType = useThemeStore((s) => s.showTeraType);
    const items = useReferenceStore((s) => s.items);
    const fetchReferenceData = useReferenceStore((s) => s.fetchReferenceData);
    const battleItems = useBattleItems();
    const megaByStone = useMegaStones();

    useEffect(() => {
        fetchPokemonIndex();
        fetchReferenceData();
    }, [fetchPokemonIndex, fetchReferenceData]);

    // Mega form id (the index entry's id, === the stone's spriteId) → its stone.
    // A Mega form has no learnset of its own on the API, so we treat it as its
    // pre-Mega species holding the stone: base moves/abilities, Mega stats/types.
    const megaByFormId = useMemo(() => {
        const map = new Map();
        for (const [slug, info] of Object.entries(megaByStone || {})) {
            if (info?.spriteId) map.set(info.spriteId, { slug, ...info });
        }
        return map;
    }, [megaByStone]);

    const [restored] = useState(loadSessionState);
    const [p1, setP1] = useState(() => (restored?.p1 ? { ...initialPokemonState(true), ...restored.p1 } : initialPokemonState(true)));
    const [p2, setP2] = useState(() => (restored?.p2 ? { ...initialPokemonState(false), ...restored.p2 } : initialPokemonState(false)));
    const [activeTab, setActiveTab] = useState('pokemon1'); // mobile: 'pokemon1' | 'damage' | 'pokemon2'
    const [showField, setShowField] = useState(false);

    const initialFieldState = {
        format: 'singles',
        weather: 'none',
        terrain: 'none',
        attackerSide: { helpingHand: false, tailwind: false, battery: false, powerSpot: false, steelySpirit: false },
        defenderSide: { reflect: false, lightScreen: false, auroraVeil: false, friendGuard: false, stealthRock: false, spikes: 0 },
    };
    const [field, setField] = useState(() => (restored?.field ? { ...initialFieldState, ...restored.field } : initialFieldState));

    // Persist the setup for the session. movesPool is dropped (huge + re-hydrated).
    useEffect(() => {
        try {
            const strip = ({ movesPool: _pool, ...rest }) => rest;
            sessionStorage.setItem(SESSION_KEY, JSON.stringify({ p1: strip(p1), p2: strip(p2), field }));
        } catch {
            // storage full/unavailable — persistence is best-effort
        }
    }, [p1, p2, field]);

    // Restore the moves pool for Pokémon revived from the session snapshot.
    useEffect(() => {
        const rehydratePool = async (pState, setP) => {
            if (!pState.pokemon || pState.movesPool?.length) return;
            const detail = await resolvePokemonDetail(pState.pokemon.id);
            if (!detail) return;
            const sortedMoves = [...(detail.moves || [])].sort((a, b) => a.name.localeCompare(b.name));
            setP(prev => ({
                ...prev,
                abilitiesList: detail.abilities?.length ? detail.abilities : prev.abilitiesList,
                movesPool: sortedMoves,
            }));
        };
        rehydratePool(p1, setP1);
        rehydratePool(p2, setP2);
        // mount-only: re-runs are driven by handleSelectPokemon, not state changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Held-in-battle items only (no mulch / fossils / TMs), each with a sprite —
    // the same curated list the team editor uses. Falls back to the full reference
    // item list if the baked battle-items dataset hasn't loaded yet.
    const itemOptions = useMemo(
        () => (battleItems.length
            ? battleItems
            : (items || []).map((i) => ({ slug: i.name, name: capitalize(i.name) }))),
        [battleItems, items],
    );

    // Handle full detail fetching + competitive-set auto-fill on selection.
    const handleSelectPokemon = async (side, pokemon) => {
        const setP = side === 'p1' ? setP1 : setP2;
        if (!pokemon) {
            setP(initialPokemonState(side === 'p1'));
            return;
        }

        // A Mega form carries its Mega stats/types in the index entry but no
        // learnset — resolve moves/abilities/usage from the pre-Mega species and
        // auto-equip the stone, mirroring how the Team Builder handles Megas.
        const mega = megaByFormId.get(pokemon.id) || null;
        const setSourceId = mega ? mega.baseId : pokemon.id;

        // Optimistic paint from the lightweight index entry.
        setP(prev => ({
            ...prev,
            pokemon,
            isMega: !!mega,
            baseStats: pokemon.baseStats || prev.baseStats,
            types: (mega ? mega.types : pokemon.types) || [],
            teraType: (mega ? mega.types?.[0] : pokemon.types?.[0]) || 'normal',
            isTerastallized: false,
            ability: '',
            abilitiesList: [],
            item: mega ? mega.slug : '',
            movesPool: [],
            moves: emptyMoveset(),
            activeMoveIndex: 0,
        }));

        // Fetch the fat detail (moves/abilities/stats) and the most-used meta set
        // together so the Pokémon arrives configured like the metagame runs it.
        const [detail, preset] = await Promise.all([
            resolvePokemonDetail(setSourceId),
            competitivePresetFor(setSourceId).catch(() => null),
        ]);

        const sortedMoves = detail
            ? [...(detail.moves || [])].sort((a, b) => a.name.localeCompare(b.name))
            : [];
        const abilities = detail?.abilities || [];
        // Non-Mega picks take stats/types from the detail; Megas keep the index's
        // Mega values set above.
        const detailStats = (!mega && detail?.stats)
            ? {
                hp: detail.stats.find(s => s.name === 'hp')?.base_stat || 0,
                attack: detail.stats.find(s => s.name === 'attack')?.base_stat || 0,
                defense: detail.stats.find(s => s.name === 'defense')?.base_stat || 0,
                'special-attack': detail.stats.find(s => s.name === 'special-attack')?.base_stat || 0,
                'special-defense': detail.stats.find(s => s.name === 'special-defense')?.base_stat || 0,
                speed: detail.stats.find(s => s.name === 'speed')?.base_stat || 0,
            }
            : null;

        const presetAbility = preset?.ability || abilities[0]?.name || '';
        const presetEvs = preset?.evs ? { ...emptyEvs(), ...preset.evs } : null;

        setP(prev => ({
            ...prev,
            baseStats: detailStats || prev.baseStats,
            types: (!mega && detail?.types) ? detail.types : prev.types,
            teraType: preset?.teraType || (!mega && detail?.types?.[0]) || prev.teraType,
            abilitiesList: abilities,
            ability: presetAbility,
            item: mega ? mega.slug : (preset?.item || prev.item || ''),
            nature: preset?.nature || prev.nature,
            evs: presetEvs || prev.evs,
            movesPool: sortedMoves,
        }));

        // Resolve the meta set's moves (or a generic attack fallback) and drop
        // them into the four slots, making the first damaging move active.
        const presetMoveNames = (preset?.moves || []).slice(0, 4);
        if (presetMoveNames.length) {
            const resolved = await Promise.all(presetMoveNames.map(async (name) => {
                const poolEntry = sortedMoves.find(m => m.name === name);
                const md = await getMoveDetails(poolEntry?.url, name);
                return md ? moveFromDetails(md) : null;
            }));
            const filled = resolved.filter(Boolean);
            if (filled.length) {
                const moves = emptyMoveset();
                filled.forEach((mv, i) => { moves[i] = mv; });
                const firstDamaging = moves.findIndex(m => m.name && m.power > 0);
                setP(prev => ({ ...prev, moves, activeMoveIndex: firstDamaging >= 0 ? firstDamaging : 0 }));
                return;
            }
        }
        if (sortedMoves.length > 0) {
            const attackNames = ['tackle', 'scratch', 'pound', 'thunderbolt', 'blizzard', 'surf', 'earthquake'];
            const firstMoveName = sortedMoves.find(m => attackNames.includes(m.name))?.name || sortedMoves[0].name;
            handleMoveChange(side, 0, firstMoveName, sortedMoves);
        }
    };

    const handleMoveChange = async (side, idx, moveName, poolOverride) => {
        const setP = side === 'p1' ? setP1 : setP2;
        const currentP = side === 'p1' ? p1 : p2;
        const mPool = poolOverride || currentP.movesPool;

        if (!moveName) {
            setP(prev => {
                const newMoves = [...prev.moves];
                newMoves[idx] = emptyMove();
                return { ...prev, moves: newMoves };
            });
            return;
        }

        const poolEntry = mPool?.find(m => m.name === moveName);
        const details = await getMoveDetails(poolEntry?.url, moveName);
        if (details) {
            setP(prev => {
                const newMoves = [...prev.moves];
                newMoves[idx] = moveFromDetails(details, prev.moves[idx]?.isCritical || false);
                return { ...prev, moves: newMoves };
            });
        }
    };

    const patchMove = (setP, idx, patch) => setP(prev => {
        const moves = [...prev.moves];
        moves[idx] = { ...moves[idx], ...patch };
        return { ...prev, moves };
    });

    const handleSwap = () => {
        setP1(p2);
        setP2(p1);
        useToastStore.getState().showToast(t('damageCalc.swapped'), 'info');
    };

    // Reversible, so no confirm: it clears at once and the toast offers Undo
    // with the snapshot taken here (the session save effect re-persists it).
    const handleResetAll = () => {
        const snapshot = { p1, p2, field };
        setP1(initialPokemonState(true));
        setP2(initialPokemonState(false));
        setField(initialFieldState);
        try {
            sessionStorage.removeItem(SESSION_KEY);
        } catch {
            // ignore storage errors
        }
        useToastStore.getState().showToast(t('damageCalc.reset'), 'info', {
            actions: [{
                label: t('toast.undo'),
                onClick: () => {
                    setP1(snapshot.p1);
                    setP2(snapshot.p2);
                    setField(snapshot.field);
                },
            }],
        });
    };

    const copyRow = (atk, def, move, r, fieldObj) => {
        const text = matchupSummary(atk, def, move, r, fieldObj);
        if (!text) return;
        navigator.clipboard.writeText(text);
        useToastStore.getState().showToast(t('damageCalc.copied'), 'success');
    };

    // vgcmulticalc-style two-way damage: every move each Pokémon carries, resolved
    // against the other. Reverse direction keeps weather / terrain / format but
    // drops the side modifiers (screens, hazards, Helping Hand belong to the
    // Pokémon-1-attacks-Pokémon-2 setup exposed in the field bar).
    const reverseField = useMemo(
        () => ({ format: field.format, weather: field.weather, terrain: field.terrain, attackerSide: {}, defenderSide: {} }),
        [field.format, field.weather, field.terrain]
    );
    const matrix12 = useMemo(
        () => p1.moves.map((m, i) => ({ move: m, index: i, result: computeMatchup(p1, p2, m, field) })),
        [p1, p2, field]
    );
    const matrix21 = useMemo(
        () => p2.moves.map((m, i) => ({ move: m, index: i, result: computeMatchup(p2, p1, m, reverseField) })),
        [p2, p1, reverseField]
    );

    // Who moves first (raw Speed stat, halved by paralysis).
    const speedInfo = useMemo(() => {
        if (!p1.pokemon || !p2.pokemon) return null;
        const spd = (p) => {
            let s = calcStat({ base: p.baseStats.speed, statKey: 'speed', level: p.level, ev: p.evs.speed, iv: p.ivs.speed, nature: p.nature });
            if (p.status === 'paralyzed') s = Math.floor(s * 0.5);
            return s;
        };
        const s1 = spd(p1);
        const s2 = spd(p2);
        return { s1, s2, faster: s1 > s2 ? 1 : (s2 > s1 ? 2 : 0) };
    }, [p1, p2]);

    // ── Render helpers ──────────────────────────────────────────────────────
    // One stat row: label · base · IV input · draggable EV bar · direct EV input · total.
    const renderStatsRow = (key, pState, setP) => {
        const natureMod = natureMultiplier(pState.nature, key);
        // Nature up / down in Showdown's red / blue, as the theme's own legible
        // danger and info inks.
        const natureColor = natureMod === 1.1 ? 'text-danger' : (natureMod === 0.9 ? 'text-info' : 'text-fg');
        const iv = pState.ivs[key] ?? 31;
        const ev = pState.evs[key] ?? 0;
        const calculated = calcStat({
            base: pState.baseStats?.[key] || 0,
            iv, ev,
            level: pState.level,
            nature: pState.nature,
            statKey: key,
        });
        const statColor = `var(${STAT_COLOR_VAR[key] ?? '--stat-hp'})`;
        const fillPct = (ev / 252) * 100;
        const setEv = (raw) => {
            const val = Math.max(0, Math.min(252, Number(raw) || 0));
            setP(prev => ({ ...prev, evs: { ...prev.evs, [key]: val } }));
        };

        return (
            <div key={key} className="flex items-center gap-1.5">
                <span className="w-7 shrink-0 text-2xs font-semibold" style={{ color: toneInk(statColor) }}>{STAT_LABELS[key]}</span>
                <span className="w-6 shrink-0 text-center font-mono text-2xs text-muted" title={t('damageCalc.base')}>{pState.baseStats?.[key] || 0}</span>
                <NumberDraftInput
                    min={0} max={31}
                    value={iv}
                    onChange={(val) => setP(prev => ({ ...prev, ivs: { ...prev.ivs, [key]: val } }))}
                    aria-label={`${key.replace(/-/g, ' ')} IV`}
                    className="w-8 shrink-0 text-center bg-bg border border-border rounded text-2xs py-0.5 font-mono focus:border-primary focus:outline-none"
                />
                <input
                    type="range" min="0" max="252" step="4"
                    value={ev}
                    onChange={(e) => setEv(e.target.value)}
                    className="ev-slider min-w-0 flex-1"
                    style={{ background: `linear-gradient(to right, ${statColor} 0%, ${statColor} ${fillPct}%, var(--color-surface-raised) ${fillPct}%, var(--color-surface-raised) 100%)` }}
                    aria-label={`${key.replace(/-/g, ' ')} EV`}
                />
                <NumberDraftInput
                    min={0} max={252} step="4"
                    value={ev}
                    onChange={setEv}
                    aria-label={`${key.replace(/-/g, ' ')} EV value`}
                    className="w-10 shrink-0 text-center bg-bg border border-border rounded text-2xs py-0.5 font-mono focus:border-primary focus:outline-none"
                />
                <span className={`w-7 shrink-0 text-right font-semibold text-2xs font-mono ${natureColor}`} title={t('damageCalc.total')}>{calculated}</span>
            </div>
        );
    };

    // A full, editable Pokémon card — identical for both sides (symmetric layout).
    const renderPokemonCard = (side, pState, setP, accent) => {
        const moveOpts = (pState.movesPool || []).map((mv) => ({ slug: mv.name, name: capitalize(mv.name) }));
        return (
            <div className="dmg-panel bg-surface border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2">
                    <span className="dmg-caps dmg-caps--title text-xs font-semibold flex items-center gap-1.5" style={{ color: toneInk(accent) }}>
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: accent }} />
                        {side === 'p1' ? 'Pokémon 1' : 'Pokémon 2'}
                        {pState.isMega && <span className="text-2xs font-semibold px-1.5 py-0.5 rounded bg-surface-raised text-muted">MEGA</span>}
                    </span>
                    <div className="flex gap-1">{(pState.types || []).map(tp => <TypeChip key={tp} type={tp} size="sm" />)}</div>
                </div>

                {/* Sprite + picker + level/status */}
                <div className="flex gap-3 items-start">
                    <div className="w-16 h-16 bg-bg border border-border rounded-xl flex items-center justify-center shrink-0 overflow-hidden">
                        {pState.pokemon ? (
                            <img
                                src={getPokemonDisplaySprite(pState.pokemon, { preferArtwork: true })}
                                alt={pState.pokemon.name}
                                className="w-14 h-14 object-contain"
                                onError={(e) => { e.target.src = getPokemonDisplaySprite(pState.pokemon); }}
                            />
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted"><circle cx="12" cy="12" r="10" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>
                        )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                        <PokemonPicker pokemons={allPokemons} value={pState.pokemon} onSelect={(p) => handleSelectPokemon(side, p)} />
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="dmg-field__label" htmlFor={`dmg-${side}-level`}>{t('damageCalc.level')}</label>
                                <NumberCounter
                                    id={`dmg-${side}-level`}
                                    value={pState.level}
                                    onChange={(v) => setP(prev => ({ ...prev, level: v }))}
                                    min={1}
                                    max={100}
                                    className="w-full"
                                    decrementLabel={t('damageCalc.decreaseLevel')}
                                    incrementLabel={t('damageCalc.increaseLevel')}
                                />
                            </div>
                            <div>
                                <label className="dmg-field__label" htmlFor={`dmg-${side}-status`}>{t('damageCalc.status')}</label>
                                <select id={`dmg-${side}-status`} className="dmg-select text-xs" value={pState.status} onChange={(e) => setP(prev => ({ ...prev, status: e.target.value }))}>
                                    {STATUSES.map((st) => <option key={st} value={st}>{t(`damageCalc.statuses.${st}`)}</option>)}
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tera — hidden when the user has Tera Type off. `isTerastallized`
                    only ever becomes true through this toggle, so the maths below
                    simply never sees it. */}
                {showTeraType && (
                    <div className="dmg-subpanel bg-bg/40 p-2.5 rounded-lg border border-border flex items-center justify-between gap-3">
                        <Switch size="sm" checked={pState.isTerastallized} onChange={(v) => setP(prev => ({ ...prev, isTerastallized: v }))} label={t('damageCalc.terastallize')} tone={accent} />
                        {/* The shared select rule sets width: 100%, which beats a
                            width utility on the select itself; the box sets it. */}
                        <div className="w-28 shrink-0">
                            <select
                                className="dmg-select text-xs py-1"
                                value={pState.teraType}
                                onChange={(e) => setP(prev => ({ ...prev, teraType: e.target.value }))}
                                disabled={!pState.isTerastallized}
                                aria-label={t('damageCalc.terastallize')}
                            >
                                {TYPES.map(tp => <option key={tp} value={tp}>{t(`types.${tp}`)}</option>)}
                            </select>
                        </div>
                    </div>
                )}

                {/* Nature + stats */}
                <div className="dmg-subpanel bg-bg/40 p-2.5 rounded-lg border border-border">
                    <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-border">
                        <label htmlFor={`dmg-${side}-nature`} className="dmg-field__label mb-0 shrink-0">{t('damageCalc.nature')}</label>
                        <select id={`dmg-${side}-nature`} className="dmg-select text-xs py-1 max-w-[13rem]" value={pState.nature} onChange={(e) => setP(prev => ({ ...prev, nature: e.target.value }))}>
                            {NATURE_OPTIONS.map(n => <option key={n.value} value={n.value}>{n.label}</option>)}
                        </select>
                    </div>
                    <div className="dmg-caps flex items-center gap-1.5 px-0.5 pb-1.5 text-2xs font-semibold text-muted">
                        <span className="w-7 shrink-0">{t('damageCalc.statHead.stat')}</span>
                        <span className="w-6 shrink-0 text-center">{t('damageCalc.statHead.base')}</span>
                        <span className="w-8 shrink-0 text-center">{t('damageCalc.statHead.iv')}</span>
                        <span className="flex-1 text-center">{t('damageCalc.statHead.ev')}</span>
                        <span className="w-10 shrink-0 text-center">{t('damageCalc.statHead.val')}</span>
                        <span className="w-7 shrink-0 text-right">{t('damageCalc.statHead.tot')}</span>
                    </div>
                    <div className="space-y-2">{STAT_KEYS.map(key => renderStatsRow(key, pState, setP))}</div>
                </div>

                {/* Ability + Item: a row each until the column is wide enough
                    for both ("Saudáve…", "(Sem Habilidade / Ne…" — audit 2026-11-09). */}
                <div className="grid grid-cols-1 2xl:grid-cols-2 gap-2 items-start">
                    <div>
                        <label htmlFor={`dmg-${side}-ability`} className="dmg-field__label">{t('damageCalc.ability')}</label>
                        <select id={`dmg-${side}-ability`} className="dmg-select text-xs" value={pState.ability} onChange={(e) => setP(prev => ({ ...prev, ability: e.target.value }))}>
                            {pState.ability && !pState.abilitiesList.some(a => a.name === pState.ability) && !BATTLE_ABILITIES.some(a => a.value === pState.ability) && (
                                <option value={pState.ability}>{capitalize(pState.ability)}</option>
                            )}
                            {pState.abilitiesList.map(a => <option key={a.name} value={a.name}>{capitalize(a.name)} {a.is_hidden ? t('damageCalc.hidden') : ''}</option>)}
                            {pState.abilitiesList.length > 0 && <option disabled>────────────</option>}
                            {BATTLE_ABILITIES.map(a => <option key={a.value} value={a.value}>{a.label ?? t('damageCalc.noAbility')}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="dmg-field__label">{t('damageCalc.heldItem')}</label>
                        <SpriteSelect
                            value={pState.item}
                            onChange={(slug) => setP(prev => ({ ...prev, item: slug }))}
                            options={itemOptions}
                            getSprite={itemSpriteUrl}
                            placeholder={t('damageCalc.noItem')}
                            noneLabel={t('damageCalc.noItem')}
                            searchPlaceholder={t('damageCalc.searchItems')}
                            buttonClassName="!py-1.5 text-xs"
                        />
                    </div>
                </div>

                {/* Moves */}
                <div className="pt-2 border-t border-border space-y-2">
                    <label className="dmg-field__label">{t('damageCalc.moves')}</label>
                    {pState.moves.map((m, idx) => (
                        <div key={idx} className="space-y-1">
                            <div className="flex items-center gap-1.5">
                                <div className="flex-1 min-w-0">
                                    <SpriteSelect
                                        value={m.name}
                                        onChange={(slug) => handleMoveChange(side, idx, slug)}
                                        options={moveOpts}
                                        placeholder={t('damageCalc.emptySlot')}
                                        noneLabel={t('damageCalc.emptySlot')}
                                        searchPlaceholder={t('damageCalc.searchMoves')}
                                        buttonClassName="!py-1 text-xs capitalize"
                                    />
                                </div>
                                {m.name && m.power > 0 && (
                                    <span className="text-2xs font-semibold uppercase px-1.5 py-1 rounded bg-surface-raised text-muted font-mono leading-none shrink-0 tracking-[0.06em]">{m.power}</span>
                                )}
                                {m.name && <TypeChip type={getEffectiveMoveType(m.type, pState.ability, m.name)} size="sm" />}
                            </div>
                            {m.name && (
                                <div className="flex items-center gap-4 pl-1">
                                    <Switch size="sm" checked={m.isCritical} onChange={(v) => patchMove(setP, idx, { isCritical: v })} label={t('damageCalc.crit')} tone={accent} />
                                    <Switch size="sm" checked={m.isSpread} onChange={(v) => patchMove(setP, idx, { isSpread: v })} label={t('damageCalc.spread')} tone={accent} />
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Remaining HP (used as the target when the other Pokémon attacks it) */}
                <div className="dmg-subpanel bg-bg/30 p-2.5 rounded-lg border border-border space-y-1.5">
                    <div className="flex items-center justify-between text-2xs font-semibold select-none">
                        <label className="text-muted" htmlFor={`dmg-${side}-hp`}>{t('damageCalc.remainingHp')}</label>
                        <span className="font-mono text-fg" aria-hidden="true">{pState.currentHp}%</span>
                    </div>
                    <input
                        id={`dmg-${side}-hp`}
                        aria-valuetext={`${pState.currentHp}%`}
                        type="range" min="1" max="100" value={pState.currentHp}
                        onChange={(e) => setP(prev => ({ ...prev, currentHp: Number(e.target.value) }))}
                        className="w-full accent-primary bg-bg rounded-lg appearance-none cursor-pointer h-2 border border-border"
                    />
                </div>
            </div>
        );
    };

    // One direction of the live damage list — attacker's full moveset vs target.
    const renderMatchupColumn = (attacker, defender, matrix, accent, fieldObj) => {
        const hasMoves = matrix.some(e => e.move.name);
        return (
            <div className="space-y-2">
                <div className="flex items-center gap-2">
                    <img
                        src={getPokemonDisplaySprite(attacker.pokemon, { preferArtwork: true })}
                        alt="" aria-hidden="true"
                        className="w-6 h-6 object-contain shrink-0"
                        onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
                    />
                    <span className="text-xs font-semibold text-fg truncate capitalize">{prettify(attacker.pokemon.name)}</span>
                    <span className="text-2xs text-muted shrink-0">→ {prettify(defender.pokemon.name)}</span>
                </div>
                {hasMoves ? matrix.map((entry) => {
                    const { move, result: r, index } = entry;
                    if (!move.name) return null;
                    const eff = r ? effectivenessLabel(r.effectiveness, t('damageCalc.immune')) : '';
                    const effColor = r && r.effectiveness > 1 ? 'text-success' : (r && r.effectiveness < 1 ? 'text-danger' : 'text-muted');
                    return (
                        <button
                            key={index}
                            type="button"
                            onClick={() => copyRow(attacker, defender, move, r, fieldObj)}
                            disabled={!r}
                            title={r ? t('damageCalc.copyCalc') : undefined}
                            // A fill, not a border: these rows sit inside the bordered
                            // live-damage panel (56 nested boxes — audit 2026-11-09).
                            className={`w-full text-left bg-surface-raised rounded-lg p-2 transition-colors ${r ? 'hover:bg-surface-hover cursor-pointer' : 'cursor-default'}`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                    <TypeChip type={r?.effectiveType || getEffectiveMoveType(move.type, attacker.ability, move.name)} size="sm" />
                                    <span className="text-xs font-semibold text-fg truncate capitalize">{prettify(move.name)}</span>
                                    {eff && <span className={`font-mono text-2xs font-semibold ${effColor}`}>{eff}</span>}
                                </div>
                                {r ? (
                                    <span className="text-xs font-semibold font-mono shrink-0" style={{ color: toneInk(accent) }}>{r.minPct}–{r.maxPct}%</span>
                                ) : (
                                    <span className="text-2xs font-semibold text-muted shrink-0">{move.category === 'status' ? t('damageCalc.statusMove') : '—'}</span>
                                )}
                            </div>
                            {r && (
                                <>
                                    <div className="dmg-bar mt-1.5" aria-hidden="true">
                                        <div className="dmg-bar__fill" style={{ width: `${Math.min(100, r.maxPct)}%` }} />
                                        <div className="dmg-bar__min" style={{ width: `${Math.min(100, r.minPct)}%` }} />
                                    </div>
                                    <div className="flex items-center justify-between mt-1">
                                        <span className={`text-2xs font-semibold ${r.koGuaranteed ? 'text-danger' : 'text-muted'}`}>{koLabel(r, t)}</span>
                                        <span className="text-2xs text-muted font-mono">{r.minDamage}–{r.maxDamage} / {r.defenderHP}</span>
                                    </div>
                                </>
                            )}
                        </button>
                    );
                }) : (
                    <p className="text-xs text-muted italic py-1">{t('damageCalc.noMoves')}</p>
                )}
            </div>
        );
    };

    const bothPicked = p1.pokemon && p2.pokemon;

    return (
        <div className="dmg-calc space-y-4">
            {/* ── FIELD BAR ─────────────────────────────────────────────── */}
            <div className="dmg-panel bg-surface border border-border rounded-xl px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    {/* Format */}
                    {/* The shared segmented control: a filter never spends the view's
                        one accent (it was a primary-filled pill), and the thumb
                        glides between options (design system v2). */}
                    <div className="order-1 segmented segmented--sm" role="group" aria-label={t('damageCalc.format')}>
                        {['singles', 'doubles'].map((f) => (
                            <button
                                key={f}
                                type="button"
                                onClick={() => setField(prev => ({ ...prev, format: f }))}
                                aria-pressed={field.format === f}
                                className="segmented__item"
                            >
                                {t(`damageCalc.formats.${f}`)}
                            </button>
                        ))}
                    </div>

                    {/* Weather */}
                    <div className="order-3 flex items-center gap-1.5 w-full min-w-0 sm:order-2 sm:w-auto">
                        <span className="dmg-caps w-14 shrink-0 text-2xs font-semibold text-muted sm:w-auto">{t('damageCalc.weather')}</span>
                        <div className="dmg-rail scroll-fade-x segmented segmented--sm min-w-0 flex-1 overflow-x-auto sm:flex-initial" role="group" aria-label={t('damageCalc.weather')}>
                            {WEATHERS.map((w) => (
                                <button
                                    key={w}
                                    type="button"
                                    onClick={() => setField(prev => ({ ...prev, weather: w }))}
                                    aria-pressed={field.weather === w}
                                    className="segmented__item shrink-0"
                                >
                                    {t(`damageCalc.weathers.${w}`)}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Terrain */}
                    <div className="order-4 flex items-center gap-1.5 w-full min-w-0 sm:order-3 sm:w-auto">
                        <span className="dmg-caps w-14 shrink-0 text-2xs font-semibold text-muted sm:w-auto">{t('damageCalc.terrain')}</span>
                        <div className="dmg-rail scroll-fade-x segmented segmented--sm min-w-0 flex-1 overflow-x-auto sm:flex-initial" role="group" aria-label={t('damageCalc.terrain')}>
                            {TERRAINS.map((tr) => (
                                <button
                                    key={tr}
                                    type="button"
                                    onClick={() => setField(prev => ({ ...prev, terrain: tr }))}
                                    aria-pressed={field.terrain === tr}
                                    className="segmented__item shrink-0"
                                >
                                    {t(`damageCalc.terrains.${tr}`)}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="order-2 ml-auto flex items-center gap-1.5 sm:order-5 sm:gap-2">
                        <button
                            onClick={() => setShowField(v => !v)}
                            className={`btn btn-outline flex items-center gap-1.5 text-xs h-8 px-2.5 sm:px-3 ${showField ? 'text-primary border-border' : ''}`}
                            title={t('damageCalc.fieldHint')}
                            aria-label={t('damageCalc.fieldEffects')}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
                            <span className="hidden sm:inline">{t('damageCalc.field')}</span>
                        </button>
                        <button onClick={handleSwap} className="btn btn-secondary flex items-center gap-1.5 text-xs h-8 px-2.5 sm:px-3" title={t('damageCalc.swapHint')} aria-label={t('damageCalc.swapHint')}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3 21 7 17 11" /><path d="M3 7h18" /><path d="M7 21 3 17 7 13" /><path d="M21 17H3" /></svg>
                            <span className="hidden sm:inline">{t('damageCalc.swap')}</span>
                        </button>
                        <button onClick={handleResetAll} className="btn btn-outline flex items-center gap-1.5 text-xs h-8 px-2.5 sm:px-3 hover:text-danger hover:border-danger" title={t('damageCalc.resetHint')} aria-label={t('damageCalc.resetHint')}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
                            <span className="hidden sm:inline">{t('damageCalc.resetShort')}</span>
                        </button>
                    </div>
                </div>

                {/* Advanced field — screens / hazards / boosts */}
                {showField && (
                    <div className="mt-3 pt-3 border-t border-border grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <span className="dmg-caps text-2xs font-semibold" style={{ color: toneInk('#F08030') }}>{t('damageCalc.attackerSide')}</span>
                            <div className="grid grid-cols-1 gap-1.5">
                                {ATTACKER_BOOSTS.map((key) => (
                                    <Switch
                                        key={key}
                                        size="sm"
                                        checked={field.attackerSide[key]}
                                        onChange={(v) => setField(prev => ({ ...prev, attackerSide: { ...prev.attackerSide, [key]: v } }))}
                                        label={t(`damageCalc.boosts.${key}`)}
                                        tone="#F08030"
                                    />
                                ))}
                            </div>
                        </div>
                        <div className="space-y-2">
                            <span className="dmg-caps text-2xs font-semibold" style={{ color: toneInk('#6890F0') }}>{t('damageCalc.defenderSide')}</span>
                            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                                {DEFENDER_SCREENS.map((m) => (
                                    <Switch
                                        key={m.key}
                                        size="sm"
                                        checked={field.defenderSide[m.key]}
                                        onChange={(v) => setField(prev => ({ ...prev, defenderSide: { ...prev.defenderSide, [m.key]: v } }))}
                                        label={m.label}
                                        tone="#6890F0"
                                    />
                                ))}
                            </div>
                            <div className="flex items-center justify-between pt-1">
                                <span className="text-2xs font-semibold text-muted">Spikes</span>
                                <div className="flex bg-bg p-0.5 rounded border border-border font-mono text-2xs font-semibold">
                                    {[0, 1, 2, 3].map((v) => (
                                        <button
                                            key={v}
                                            onClick={() => setField(prev => ({ ...prev, defenderSide: { ...prev.defenderSide, spikes: v } }))}
                                            className={`px-2 py-0.5 rounded-sm ${field.defenderSide.spikes === v ? 'bg-primary text-on-primary' : 'text-muted hover:text-fg'}`}
                                        >
                                            {v}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* ── Mobile tabs ───────────────────────────────────────────── */}
            {/* The design system's segmented control (it was a hand-made Volt
                pill row, the page's loudest object). */}
            <div className="lg:hidden segmented segmented--block" role="group" aria-label={t('damageCalc.damageTab')}>
                {[
                    { key: 'pokemon1', label: 'Pokémon 1' },
                    { key: 'damage', label: t('damageCalc.damageTab') },
                    { key: 'pokemon2', label: 'Pokémon 2' },
                ].map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => setActiveTab(tab.key)}
                        aria-pressed={activeTab === tab.key}
                        className="segmented__item touch-target--y touch-target"
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* While a Pokémon is being edited on a phone, the result it
                changes is a tab away: its best hit rides along under the tabs,
                updating as EVs, nature or moves change (signed-in pass,
                2026-11-09). */}
            {bothPicked && activeTab !== 'damage' && (() => {
                const editing = activeTab === 'pokemon1';
                const best = bestHit(editing ? matrix12 : matrix21);
                const taken = bestHit(editing ? matrix21 : matrix12);
                if (!best && !taken) return null;
                return (
                    <button type="button" className="dmg-peek lg:hidden" onClick={() => setActiveTab('damage')}>
                        {best && (
                            <span className="dmg-peek__line">
                                <span className="dmg-peek__label">{t('damageCalc.peekDeals')}</span>
                                <span className="dmg-peek__move">{prettify(best.move.name)}</span>
                                <span className="dmg-peek__pct">{best.result.minPct}–{best.result.maxPct}%</span>
                            </span>
                        )}
                        {taken && (
                            <span className="dmg-peek__line">
                                <span className="dmg-peek__label">{t('damageCalc.peekTakes')}</span>
                                <span className="dmg-peek__move">{prettify(taken.move.name)}</span>
                                <span className="dmg-peek__pct">{taken.result.minPct}–{taken.result.maxPct}%</span>
                            </span>
                        )}
                        <ChevronRight className="dmg-peek__chevron" aria-hidden="true" />
                    </button>
                );
            })()}

            {/* ── BODY: P1 | live damage | P2 ───────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className={`lg:col-span-4 ${activeTab === 'pokemon1' ? 'block' : 'hidden'} lg:block`}>
                    {renderPokemonCard('p1', p1, setP1, '#F08030')}
                </div>

                {/* Live damage (centerpiece) */}
                <div className={`lg:col-span-4 ${activeTab === 'damage' ? 'block' : 'hidden'} lg:block`}>
                    <div className="dmg-panel bg-surface border border-border rounded-xl p-4 space-y-4 lg:sticky lg:top-4">
                        <div className="flex items-center justify-between border-b border-border pb-2">
                            <span className="dmg-caps dmg-caps--title text-xs font-semibold text-fg flex items-center gap-1.5">
                                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" /></svg>
                                {t('damageCalc.liveDamage')}
                            </span>
                            {speedInfo && (
                                <span className="text-2xs font-semibold" title={t('damageCalc.speedHint')}>
                                    {speedInfo.faster === 0
                                        ? <span className="text-muted">{t('damageCalc.speedTie', { s: speedInfo.s1 })}</span>
                                        : <span style={{ color: toneInk(speedInfo.faster === 1 ? '#F08030' : '#6890F0') }}>⚡ {t('damageCalc.fasterFirst', { n: speedInfo.faster, s1: speedInfo.s1, s2: speedInfo.s2 })}</span>}
                                </span>
                            )}
                        </div>

                        {bothPicked ? (
                            <>
                                {renderMatchupColumn(p1, p2, matrix12, '#F08030', field)}
                                <div className="border-t border-dashed border-border" />
                                {renderMatchupColumn(p2, p1, matrix21, '#6890F0', reverseField)}
                                <p className="text-2xs text-muted leading-tight pt-1">
                                    {t('damageCalc.copyHint')}
                                </p>
                            </>
                        ) : (
                            <div className="text-center py-10 text-muted text-sm border border-dashed border-border rounded-xl">
                                {t('damageCalc.pickTwo')}
                            </div>
                        )}
                    </div>
                </div>

                <div className={`lg:col-span-4 ${activeTab === 'pokemon2' ? 'block' : 'hidden'} lg:block`}>
                    {renderPokemonCard('p2', p2, setP2, '#6890F0')}
                </div>
            </div>
        </div>
    );
}
