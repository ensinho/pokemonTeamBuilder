import { describe, it, expect } from 'vitest';
import pokemonIndexFile from '../../public/data/pokemon-index.json';
import { parseShowdownPaste, parseSetHeader } from './showdownImport';
import { buildShowdownExportText } from './showdownExport';

const INDEX = pokemonIndexFile.pokemons;

describe('parseSetHeader', () => {
    it('parses plain species, item, gender, and nickname', () => {
        expect(parseSetHeader('Garchomp @ Rocky Helmet')).toEqual({ species: 'Garchomp', nickname: '', item: 'Rocky Helmet' });
        expect(parseSetHeader('Landshark (Garchomp) (M) @ Life Orb')).toEqual({ species: 'Garchomp', nickname: 'Landshark', item: 'Life Orb' });
        expect(parseSetHeader('Indeedee-F (F) @ Psychic Seed')).toEqual({ species: 'Indeedee-F', nickname: '', item: 'Psychic Seed' });
        expect(parseSetHeader('Raichu-Alola')).toEqual({ species: 'Raichu-Alola', nickname: '', item: '' });
    });
});

describe('parseShowdownPaste', () => {
    it('parses a full competitive Showdown paste including forms, shiny, tera, EVs, IVs, and moves', () => {
        const paste = `=== [gen9vgc2025] Sun Squad ===

Raichu-Alola @ Focus Sash
Ability: Surge Surfer
Level: 50
Shiny: Yes
Tera Type: Electric
EVs: 4 HP / 252 SpA / 252 Spe
Timid Nature
IVs: 0 Atk
- Rising Voltage
- Psychic
- Fake Out
- Protect

Indeedee-F (F) @ Psychic Seed
Ability: Psychic Surge
Tera Type: Fairy
EVs: 252 HP / 252 Def / 4 SpD
Bold Nature
IVs: 0 Atk / 0 Spe
- Follow Me
- Helping Hand
- Trick Room
- Dazzling Gleam

Great Tusk @ Booster Energy
Ability: Protosynthesis
EVs: 252 Atk / 4 Def / 252 Spe
Jolly Nature
- Headlong Rush
- Close Combat
- Ice Spinner
- Protect`;

        const parsed = parseShowdownPaste(paste, INDEX);
        expect(parsed.teamName).toBe('Sun Squad');
        expect(parsed.unresolved).toEqual([]);
        expect(parsed.sets).toHaveLength(3);

        const [raichu, indeedee, tusk] = parsed.sets;
        expect(raichu.id).toBe(26);
        expect(raichu.entry.id).toBe(10100);
        expect(raichu.item).toBe('Focus Sash');
        expect(raichu.ability).toBe('Surge Surfer');
        expect(raichu.isShiny).toBe(true);
        expect(raichu.teraType).toBe('Electric');
        expect(raichu.nature).toBe('timid');
        expect(raichu.evs).toEqual({ hp: 4, 'special-attack': 252, speed: 252 });
        expect(raichu.ivs).toEqual({ attack: 0 });
        expect(raichu.moves).toEqual(['Rising Voltage', 'Psychic', 'Fake Out', 'Protect']);

        expect(indeedee.id).toBe(876);
        expect(indeedee.name).toBe('Indeedee-F');
        expect(indeedee.ivs).toEqual({ attack: 0, speed: 0 });

        expect(tusk.id).toBe(984);
        expect(tusk.moves).toHaveLength(4);
    });

    it('round-trips a team exported by buildShowdownExportText', () => {
        const members = [
            {
                id: 445,
                name: 'garchomp',
                customization: {
                    item: 'life-orb',
                    ability: 'rough-skin',
                    nature: 'jolly',
                    teraType: 'ground',
                    isShiny: true,
                    level: 50,
                    evs: { hp: 0, attack: 252, defense: 0, 'special-attack': 0, 'special-defense': 4, speed: 252 },
                    ivs: { hp: 31, attack: 31, defense: 31, 'special-attack': 0, 'special-defense': 31, speed: 31 },
                    moves: ['earthquake', 'dragon-claw', 'swords-dance', 'protect'],
                },
            },
            {
                id: 10100,
                name: 'Alolan Raichu',
                apiName: 'raichu-alola',
                customization: {
                    item: 'focus-sash',
                    ability: 'surge-surfer',
                    nature: 'timid',
                    teraType: 'psychic',
                    isShiny: false,
                    level: 50,
                    evs: { hp: 4, attack: 0, defense: 0, 'special-attack': 252, 'special-defense': 0, speed: 252 },
                    ivs: { hp: 31, attack: 0, defense: 31, 'special-attack': 31, 'special-defense': 31, speed: 31 },
                    moves: ['thunderbolt', 'psychic', 'fake-out', 'protect'],
                },
            },
        ];

        const paste = buildShowdownExportText(members);
        const parsed = parseShowdownPaste(paste, INDEX);
        expect(parsed.unresolved).toEqual([]);
        expect(parsed.sets).toHaveLength(2);
        expect(parsed.sets[0].id).toBe(445);
        expect(parsed.sets[0].isShiny).toBe(true);
        expect(parsed.sets[1].entry.id).toBe(10100);
        expect(parsed.sets[1].nature).toBe('timid');
    });

    it('reports unrecognized species without failing valid ones and caps at 6 Pokémon', () => {
        const paste = `Pikachu @ Light Ball
- Thunderbolt

MissingNo @ Master Ball
- Water Gun

Charizard @ Charizardite Y
- Heat Wave`;
        const parsed = parseShowdownPaste(paste, INDEX);
        expect(parsed.sets.map((s) => s.id)).toEqual([25, 6]);
        expect(parsed.unresolved).toEqual(['MissingNo']);
    });
});
