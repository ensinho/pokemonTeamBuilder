import { describe, it, expect } from 'vitest';

import { isAce } from './ace.js';
import { decide } from './index.js';
import { scenario } from './testing/scenario.js';

/**
 * The Mega trap, in the real simulator: after `-mega` the species is renamed
 * (`Metagross-Mega`, its `baseSpecies.name` too), and an AI that knew its ace
 * by name would switch the Mega of the day out like any other Pokémon.
 */
const METAGROSS = 'Metagross @ Metagrossite\nAbility: Clear Body\nEVs: 4 HP / 252 Atk / 252 Spe\nJolly Nature\n- Meteor Mash\n- Hammer Arm\n- Iron Defense\n- Agility';
const SKARMORY = 'Skarmory @ Leftovers\nAbility: Sturdy\nEVs: 252 HP / 252 Def\nImpish Nature\n- Brave Bird\n- Roost\n- Spikes\n- Iron Head';
// Faster than nothing here, and its first move (Energy Ball) is resisted, so
// the turn the Mega Evolves never knocks it out — a fainted Mega reverts.
const CHANDELURE = 'Chandelure @ Leftovers\nAbility: Flash Fire\nEVs: 252 SpA / 252 Spe\nTimid Nature\n- Fire Blast\n- Shadow Ball\n- Energy Ball\n- Overheat';

describe('the ace after it Mega Evolves', () => {
    it('is renamed by the simulator but still the ace by its base form', () => {
        const { match } = scenario({ p1: CHANDELURE, p2: METAGROSS, turns: [['move 3', 'move 1 mega']], championId: 'steven' });
        const mon = match.battle.sides[1].active[0];
        expect(mon.species.name).toBe('Metagross-Mega');
        expect(mon.baseSpecies.name).toBe('Metagross-Mega');
        expect(isAce(mon, { aceSpecies: 'Metagross' })).toBe(true);
        expect(isAce(match.battle.sides[0].active[0], { aceSpecies: 'Metagross' })).toBe(false);
        expect(isAce(mon, { aceSpecies: 'Garchomp' })).toBe(false);
    });

    it('stays in against a KO it could escape, as an ace does', () => {
        const { input } = scenario({
            p1: CHANDELURE,
            p2: `${METAGROSS}\n\n${SKARMORY}`,
            turns: [['move 3', 'move 1 mega']],
            set: { p2: { hpPct: 30 } },
            championId: 'steven',
        });
        const { choice, trace } = decide({ ...input, aceSpecies: 'Metagross' });
        expect(choice.startsWith('move')).toBe(true);
        const switches = trace.candidates.filter((c) => c.kind === 'switch');
        expect(switches.length).toBeGreaterThan(0);
        for (const candidate of switches) expect(candidate.reason).toBe('the ace stays');
    });
});
