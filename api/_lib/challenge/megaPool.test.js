import { describe, it, expect } from 'vitest';
import { Dex, Teams } from '@pkmn/sim';

import { createMatch, apply, owes, requestOf } from './engine.js';
import { shiftDayKey, weekdayOf } from './day.js';
import { EXCLUDED_MEGAS, MEGA_SETS, SUNDAY_MEGA } from './megaSets.js';
import { publicMega, tierDayIndex } from './megaPool.js';
import { block, EVEN_SPREAD, STEVEN_POOL } from './pool.js';
import {
    aceFor, championLineupFor, championTeamTextFor, coreFor, dayMegaFor, difficultyFor, publicLineup,
} from './rotation.js';

const bst = (species) => Object.values(species.baseStats).reduce((sum, n) => sum + n, 0);

/** The fair band, recomputed from the simulator (megaSets.js explains each rule). */
const fairBand = () => Dex.species.all().filter((species) => species.isMega
    && species.requiredItem
    && bst(species) <= 640
    && !species.tags.some((tag) => ['Restricted Legendary', 'Mythical', 'Sub-Legendary'].includes(tag))
    && !['Uber', 'AG', 'CAP'].includes(species.natDexTier)).map((species) => species.name);

const LATE_BLOOMERS = new Set(['Mawile-Mega', 'Medicham-Mega']);
const LEAVES_THE_FIELD = new Set(['uturn', 'voltswitch', 'flipturn', 'partingshot', 'teleport', 'batonpass', 'chillyreception', 'shedtail']);
const FAINTS_ITSELF = new Set(['explosion', 'selfdestruct', 'memento', 'healingwish', 'lunardance', 'finalgambit', 'mistyexplosion']);

const learnable = (name) => {
    const ids = new Set();
    for (let species = Dex.species.get(name); species?.exists; species = species.prevo ? Dex.species.get(species.prevo) : null) {
        for (const id of Object.keys(Dex.species.getLearnsetData(species.id)?.learnset || {})) ids.add(id);
    }
    return ids;
};

describe('the Mega band', () => {
    it("matches the simulator's own data — a new or retiered Mega fails here", () => {
        const listed = [...MEGA_SETS.map((entry) => entry.mega), ...Object.keys(EXCLUDED_MEGAS)].sort();
        expect(listed).toEqual(fairBand().sort());
        expect(MEGA_SETS.filter((entry) => entry.tier === 'dp')).toHaveLength(29);
        expect(MEGA_SETS.filter((entry) => entry.tier === 'platinum')).toHaveLength(12);
        expect(MEGA_SETS.filter((entry) => entry.tier === 'rematch')).toHaveLength(22);
    });

    it('puts each Mega in the tier its BST says, Huge Power and Pure Power late', () => {
        for (const entry of MEGA_SETS) {
            const total = bst(Dex.species.get(entry.mega));
            if (LATE_BLOOMERS.has(entry.mega)) expect(entry.tier, entry.mega).toBe('rematch');
            else if (total <= 590) expect(entry.tier, entry.mega).toBe('dp');
            else if (total <= 610) expect(entry.tier, entry.mega).toBe('platinum');
            else expect(entry.tier, entry.mega).toBe('rematch');
        }
    });

    it.each([...MEGA_SETS, SUNDAY_MEGA].map((entry) => [entry.mega, entry]))('%s has a real set that keeps the ace on the field', (_, entry) => {
        const forme = Dex.species.get(entry.mega);
        const base = Dex.species.get(forme.baseSpecies);
        expect(entry.source).toBeTruthy();
        expect(entry.moves).toHaveLength(4);
        expect(Object.values(base.abilities)).toContain(entry.ability);
        expect(Dex.natures.get(entry.nature).exists).toBe(true);
        expect(Dex.items.get(forme.requiredItem).megaStone).toBeTruthy();
        const moves = learnable(base.name);
        for (const name of entry.moves) {
            const move = Dex.moves.get(name);
            expect(move.exists, name).toBe(true);
            expect(moves.has(move.id), `${base.name} learns ${name}`).toBe(true);
            expect(LEAVES_THE_FIELD.has(move.id), `${name} switches the ace out`).toBe(false);
            expect(FAINTS_ITSELF.has(move.id), `${name} makes the ace faint`).toBe(false);
        }
    });

    it('Mega Evolves every set on its first move in the real simulator', () => {
        const foe = 'Snorlax\nAbility: Thick Fat\n- Body Slam\n- Rest';
        for (const entry of [...MEGA_SETS, SUNDAY_MEGA]) {
            const forme = Dex.species.get(entry.mega);
            const text = block({
                species: forme.baseSpecies, item: forme.requiredItem, ability: entry.ability, nature: entry.nature, evs: entry.evs || EVEN_SPREAD, moves: entry.moves,
            });
            const match = createMatch({ seed: [1, 2, 3, 4], teams: { p1: foe, p2: text }, names: { p1: 'A', p2: 'B' } });
            expect(requestOf(match.battle, 'p2').active[0].canMegaEvo, entry.mega).toBe(true);
            expect(apply(match, 'p1', 'move 1').ok).toBe(true);
            expect(apply(match, 'p2', 'move 1 mega').ok, entry.mega).toBe(true);
            const p2 = match.lines.p2.join('\n');
            expect(p2, entry.mega).toContain('|-mega|p2a:');
            expect(p2).not.toContain('|error|');
            expect(match.battle.sides[1].pokemon[0].species.name).toBe(Dex.species.get(entry.mega).name);
        }
    });
});

describe("Steven's rotation and the Mega of the day", () => {
    const START = '2026-12-21';
    const DAYS = Array.from({ length: 730 }, (_, i) => shiftDayKey(START, i));
    const steven = DAYS.map((day) => ({ day, lineup: championLineupFor(day, 'steven'), mega: dayMegaFor(day, 'steven') }));
    const tierOf = new Map(MEGA_SETS.map((entry) => [entry.mega, entry.tier]));
    const pool = new Map(STEVEN_POOL.map((entry) => [entry.species, entry]));

    it("has Cynthia's shape, with the day's Mega closing", () => {
        for (const { day, lineup, mega } of steven) {
            const count = (tier) => lineup.filter((mon) => mon.tier === tier).length;
            expect([count('frequent'), count('occasional'), count('wildcard'), count('core')]).toEqual([3, 1, 1, 1]);
            expect(lineup[5]).toMatchObject({ species: mega.species, dexNum: mega.dexNum, mega: mega.mega });
            expect(aceFor(day, 'steven')).toBe(mega.species);
            expect(lineup[0].tier).toBe('frequent');
            for (const mon of lineup.slice(0, 5)) if (!mon.wildcard) expect(pool.has(mon.species)).toBe(true);
        }
    });

    it('is Mega Metagross every Sunday, and a Mega of the weekday tier on the other days', () => {
        for (const { day, mega } of steven) {
            const difficulty = difficultyFor(day);
            if (weekdayOf(day) === 0) expect(mega.mega).toBe('Metagross-Mega');
            else expect(tierOf.get(mega.mega), day).toBe(difficulty);
        }
    });

    it('never brings a species twice — the Mega, its five and the wildcard are six base forms', () => {
        for (const { day, lineup } of steven) {
            const bases = lineup.map((mon) => Dex.species.get(mon.species).baseSpecies);
            expect(new Set(bases).size, `${day}: ${bases.join(', ')}`).toBe(6);
        }
    });

    it('never repeats a Mega inside a week, and uses every Mega of a tier within its cycle', () => {
        for (let i = 0; i < steven.length; i += 1) {
            const window = steven.slice(Math.max(0, i - 6), i).map(({ mega }) => mega.mega);
            if (steven[i].mega.mega !== 'Metagross-Mega') expect(window, steven[i].day).not.toContain(steven[i].mega.mega);
        }
        const seen = new Set(steven.map(({ mega }) => mega.mega));
        for (const entry of MEGA_SETS) expect(seen.has(entry.mega), entry.mega).toBe(true);
    });

    it('steps around a clash: Mega Skarmory never stands beside Skarmory', () => {
        const clashes = steven.filter(({ day }) => {
            const { frequent, occasional } = coreFor(day, 'steven');
            return [...frequent, occasional].includes('Skarmory');
        });
        expect(clashes.length).toBeGreaterThan(100);
        for (const { mega } of clashes) expect(mega.mega).not.toBe('Skarmory-Mega');
    });

    it('counts each tier on its own calendar', () => {
        expect(tierDayIndex('2026-10-12', 'dp')).toBe(0); // a Monday
        expect(tierDayIndex('2026-10-13', 'dp')).toBe(1);
        expect(tierDayIndex('2026-10-19', 'dp')).toBe(2);
        expect(tierDayIndex('2026-10-14', 'platinum')).toBe(0);
        expect(tierDayIndex('2026-10-21', 'platinum')).toBe(2);
    });

    it('builds a level-50 team the sim imports, and shows the Mega but not its set', () => {
        for (const { day, lineup } of steven.slice(0, 7)) {
            const sets = Teams.import(championTeamTextFor(day, 'steven'));
            expect(sets).toHaveLength(6);
            expect(Dex.items.get(sets[5].item).megaStone).toBeTruthy();
            const shown = publicLineup(lineup);
            expect(shown[5]).toEqual({ species: lineup[5].species, dexNum: lineup[5].dexNum, mega: lineup[5].mega });
            expect(JSON.stringify(shown)).not.toMatch(/moves|item|ability/);
        }
        const doc = publicMega(dayMegaFor('2026-12-27', 'steven'));
        expect(doc).toEqual({
            forme: 'Metagross-Mega', species: 'Metagross', dexNum: 376, types: ['Steel', 'Psychic'], stone: 'Metagrossite', ability: 'Tough Claws',
        });
    });

    it('leaves Cynthia and Blue without a Mega', () => {
        for (const day of DAYS.slice(0, 14)) {
            expect(dayMegaFor(day, 'cynthia')).toBeNull();
            expect(dayMegaFor(day, 'blue')).toBeNull();
            expect(championLineupFor(day, 'blue').some((mon) => mon.mega)).toBe(false);
        }
    });

    it('battles every weekday team without a simulator error', () => {
        for (const { day } of steven.slice(0, 7)) {
            const match = createMatch({
                seed: [5, 6, 7, 8],
                teams: { p1: 'Snorlax\nAbility: Thick Fat\n- Body Slam\n- Rest', p2: championTeamTextFor(day, 'steven') },
                names: { p1: 'A', p2: 'Steven' },
            });
            for (let turn = 0; turn < 3 && !match.battle.ended; turn += 1) {
                for (const side of ['p1', 'p2']) {
                    if (owes(match.battle, side)) expect(apply(match, side, 'default').ok).toBe(true);
                }
            }
            expect(match.lines.p2.join('\n')).not.toContain('|error|');
        }
    });
});
