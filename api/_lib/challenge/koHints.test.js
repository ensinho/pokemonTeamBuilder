import { describe, expect, it } from 'vitest';

import { createEstimator } from '../ai/estimate.js';
import { estimationClone } from '../ai/fog.js';
import { apply, createMatch, snapshot } from './engine.js';
import { koHints, tierOf } from './koHints.js';

const SEED = [1, 2, 3, 4];
const NAMES = { p1: 'Trainer', p2: 'Steven' };
const PLAYER = `Garchomp @ Life Orb
Ability: Rough Skin
EVs: 252 Atk / 4 SpD / 252 Spe
Jolly Nature
- Earthquake
- Dragon Claw
- Swords Dance
- Fire Fang

Pelipper @ Damp Rock
Ability: Drizzle
EVs: 252 HP / 252 SpA
Modest Nature
- Hurricane
- Surf
- Roost
- U-turn`;

const metagross = (spread, item = 'Metagrossite') => `Metagross @ ${item}
Ability: Clear Body
${spread}
- Meteor Mash
- Hammer Arm
- Iron Defense
- Agility

Skarmory @ Leftovers
Ability: Sturdy
EVs: 252 HP / 252 Def
Impish Nature
- Brave Bird
- Roost
- Spikes
- Whirlwind`;

const BULKY = 'EVs: 252 HP / 252 Def\nImpish Nature';
const FRAIL = 'EVs: 252 Atk / 252 Spe\nJolly Nature';

const matchWith = (p2) => createMatch({ seed: SEED, teams: { p1: PLAYER, p2 }, names: NAMES });

describe('tierOf', () => {
    it('counts hits from the middle of the roll', () => {
        expect(tierOf({ min: 85, max: 100 }, 90)).toBe('ko');
        expect(tierOf({ min: 40, max: 50 }, 90)).toBe('2');
        expect(tierOf({ min: 10, max: 12 }, 90)).toBe('3');
        expect(tierOf({ min: 0, max: 0 }, 90)).toBe(null);
    });
});

describe('koHints', () => {
    it('only on the easy days', () => {
        const { battle, lines } = matchWith(metagross(BULKY));
        expect(koHints(battle, lines.p1, 'dp')).not.toBe(null);
        expect(koHints(battle, lines.p1, 'platinum')).not.toBe(null);
        expect(koHints(battle, lines.p1, 'rematch')).toBe(null);
        expect(koHints(battle, lines.p1, 'world')).toBe(null);
    });

    it('reads only what the player has seen: a hidden bulky spread hints like a frail one', () => {
        const bulky = matchWith(metagross(BULKY));
        const frail = matchWith(metagross(FRAIL));
        // With the real spreads the answers differ (Earthquake 2HKOs the bulky
        // one, OHKOs the frail one), so equal hints below prove the fog.
        const rawTier = ({ battle }, moveId) => {
            const est = createEstimator(estimationClone(snapshot(battle)));
            const foe = est.battle.sides[1].active[0];
            return tierOf(est.damage(est.battle.sides[0].active[0], foe, moveId), foe.hp);
        };
        expect(rawTier(bulky, 'earthquake')).toBe('2');
        expect(rawTier(frail, 'earthquake')).toBe('ko');
        const a = koHints(bulky.battle, bulky.lines.p1, 'dp');
        const b = koHints(frail.battle, frail.lines.p1, 'dp');
        expect(a).toEqual(b);
        // Damaging moves only; Swords Dance gets nothing.
        expect(Object.keys(a).sort()).toEqual(['dragonclaw', 'earthquake', 'firefang']);
        expect(a.earthquake).toBe('ko');
    });

    it('fogs the Mega of the day after it Mega Evolves (its species name changed under it)', () => {
        const run = (spread) => {
            const match = matchWith(metagross(spread));
            apply(match, 'p1', 'move 3'); // Swords Dance
            apply(match, 'p2', 'move 3 mega'); // Iron Defense, Mega Evolving
            expect(match.battle.sides[1].active[0].species.name).toBe('Metagross-Mega');
            return koHints(match.battle, match.lines.p1, 'platinum');
        };
        expect(run(BULKY)).toEqual(run(FRAIL));
    });

    it('says nothing on a forced switch', () => {
        const match = createMatch({
            seed: SEED,
            teams: { p1: PLAYER, p2: `Shedinja @ Focus Sash\nAbility: Wonder Guard\n- Shadow Sneak\n- X-Scissor\n- Swords Dance\n- Protect\n\n${metagross(BULKY)}` },
            names: NAMES,
        });
        apply(match, 'p1', 'move 4'); // Fire Fang knocks Shedinja out
        apply(match, 'p2', 'move 1'); // Shadow Sneak first
        expect(koHints(match.battle, match.lines.p1, 'dp')).toBe(null);
    });
});
