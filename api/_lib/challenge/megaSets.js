/**
 * Every Mega that can be a day's ace, with its one set. Server-only, like the
 * pools: a set is hidden information until it is used.
 *
 * ## The fair band (measured 2026-12-19 on @pkmn/sim 0.10.11)
 *
 * From the simulator's 89 Megas, the band keeps those with a Mega Stone, BST ≤
 * 640, none of the Restricted / Mythical / Sub-Legendary tags and a National
 * Dex tier outside Uber / AG / CAP — 64 of them. `megaSets.test.js` recomputes
 * the band from the Dex, so an engine upgrade that adds or retiers one fails
 * there instead of drifting silently.
 *
 * ## Tiers are disjoint, so the Mega grows through the week
 *
 *  - `dp`       (Mon/Tue) BST ≤ 590 — 29 Megas.
 *  - `platinum` (Wed/Thu) BST 591–610 — 12.
 *  - `rematch`  (Fri/Sat) BST 611–640, plus Mawile and Medicham — 22.
 *  - `world`    (Sun) is always Mega Metagross (`SUNDAY_MEGA`, Enzo's call).
 *
 * Disjoint tiers also make a repeat across tiers impossible: a Mega seen on
 * Tuesday cannot come back on Wednesday.
 *
 * Adjustments, each on purpose:
 *  - Mawile (Huge Power) and Medicham (Pure Power) have a low BST but hit like
 *    Ubers, so they wait for Friday (`tier: 'rematch'`).
 *  - Golisopod is left out: Emergency Exit drags the ace out at half HP, and the
 *    ace never leaves the field.
 *  - No set carries a move that switches its user out (U-turn, Volt Switch,
 *    Flip Turn, Parting Shot, Teleport) or makes it faint itself (Explosion,
 *    Self-Destruct, Memento): same reason.
 *
 * ## Where the sets come from
 *
 * The old Megas (Gen 6) come from Showdown's own random-battle data:
 * `gen9-mega-invasion` (the Gen 9 "Mega Invasion" sets in `@pkmn/randoms`) or,
 * for the ones it lacks, `gen7-random`. The 32 Megas of Legends Z-A have no
 * Showdown set anywhere yet, so theirs are our own (`design`), built around the
 * Mega's ability (Mega Sol wants Solar Beam, No Guard wants Focus Blast). A
 * Showdown set we changed is also `design`, and its comment says what changed.
 *
 * The item is always the Mega Stone (`Dex.species.get(mega).requiredItem`);
 * the ability is the base form's, which only matters until it Mega Evolves on
 * its first move. The spread is the pools' `EVEN_SPREAD`: what makes Friday's
 * Mega harder than Monday's is the Mega itself and the AI's profile.
 */

const G9M = 'showdown:gen9-mega-invasion';
const G7R = 'showdown:gen7-random';
const DESIGN = 'design';

/**
 * @type {Array<{mega: string, tier: 'dp'|'platinum'|'rematch', ability: string, nature: string, moves: string[], source: string}>}
 */
export const MEGA_SETS = [
    // ── dp: Mon/Tue, BST ≤ 590 ────────────────────────────────────────────
    { mega: 'Sableye-Mega', tier: 'dp', ability: 'Prankster', nature: 'Calm', moves: ['Calm Mind', 'Will-O-Wisp', 'Dark Pulse', 'Recover'], source: G9M },
    { mega: 'Beedrill-Mega', tier: 'dp', ability: 'Swarm', nature: 'Jolly', moves: ['Poison Jab', 'X-Scissor', 'Knock Off', 'Swords Dance'], source: G7R },
    { mega: 'Audino-Mega', tier: 'dp', ability: 'Regenerator', nature: 'Bold', moves: ['Dazzling Gleam', 'Fire Blast', 'Wish', 'Protect'], source: G7R },
    { mega: 'Banette-Mega', tier: 'dp', ability: 'Frisk', nature: 'Adamant', moves: ['Poltergeist', 'Will-O-Wisp', 'Encore', 'Shadow Sneak'], source: DESIGN }, // G9M with Shadow Sneak for Destiny Bond
    { mega: 'Chimecho-Mega', tier: 'dp', ability: 'Levitate', nature: 'Modest', moves: ['Psychic', 'Shadow Ball', 'Dazzling Gleam', 'Calm Mind'], source: DESIGN },
    { mega: 'Sharpedo-Mega', tier: 'dp', ability: 'Speed Boost', nature: 'Adamant', moves: ['Crunch', 'Waterfall', 'Psychic Fangs', 'Protect'], source: DESIGN }, // G7R with Protect for Ice Fang
    { mega: 'Camerupt-Mega', tier: 'dp', ability: 'Solid Rock', nature: 'Modest', moves: ['Fire Blast', 'Earth Power', 'Ancient Power', 'Will-O-Wisp'], source: G9M },
    { mega: 'Skarmory-Mega', tier: 'dp', ability: 'Sturdy', nature: 'Adamant', moves: ['Brave Bird', 'Iron Head', 'Swords Dance', 'Roost'], source: DESIGN },
    { mega: 'Absol-Mega', tier: 'dp', ability: 'Justified', nature: 'Jolly', moves: ['Knock Off', 'Play Rough', 'Sucker Punch', 'Swords Dance'], source: DESIGN }, // G7R with Sucker Punch for Superpower
    { mega: 'Falinks-Mega', tier: 'dp', ability: 'Defiant', nature: 'Jolly', moves: ['No Retreat', 'Close Combat', 'Iron Head', 'Knock Off'], source: DESIGN },
    { mega: 'Manectric-Mega', tier: 'dp', ability: 'Lightning Rod', nature: 'Timid', moves: ['Thunderbolt', 'Flamethrower', 'Snarl', 'Thunder Wave'], source: DESIGN }, // G7R without Volt Switch and Hidden Power
    { mega: 'Crabominable-Mega', tier: 'dp', ability: 'Iron Fist', nature: 'Adamant', moves: ['Ice Hammer', 'Drain Punch', 'Earthquake', 'Bulk Up'], source: DESIGN },
    { mega: 'Pidgeot-Mega', tier: 'dp', ability: 'Big Pecks', nature: 'Timid', moves: ['Hurricane', 'Heat Wave', 'Roost', 'Work Up'], source: G7R },
    { mega: 'Glalie-Mega', tier: 'dp', ability: 'Inner Focus', nature: 'Jolly', moves: ['Body Slam', 'Earthquake', 'Ice Shard', 'Spikes'], source: DESIGN }, // G9M with Ice Shard for Freeze-Dry (physical under Refrigerate)
    { mega: 'Lopunny-Mega', tier: 'dp', ability: 'Limber', nature: 'Jolly', moves: ['High Jump Kick', 'Return', 'Ice Punch', 'Fake Out'], source: DESIGN }, // G7R with Ice Punch and Fake Out for Substitute and Power-Up Punch
    { mega: 'Froslass-Mega', tier: 'dp', ability: 'Snow Cloak', nature: 'Timid', moves: ['Blizzard', 'Shadow Ball', 'Will-O-Wisp', 'Spikes'], source: DESIGN },
    { mega: 'Malamar-Mega', tier: 'dp', ability: 'Contrary', nature: 'Adamant', moves: ['Superpower', 'Knock Off', 'Psycho Cut', 'Rock Slide'], source: DESIGN },
    { mega: 'Clefable-Mega', tier: 'dp', ability: 'Magic Guard', nature: 'Modest', moves: ['Moonblast', 'Flamethrower', 'Calm Mind', 'Moonlight'], source: DESIGN },
    { mega: 'Golurk-Mega', tier: 'dp', ability: 'Iron Fist', nature: 'Adamant', moves: ['Earthquake', 'Shadow Punch', 'Drain Punch', 'Ice Punch'], source: DESIGN },
    { mega: 'Raichu-Mega-X', tier: 'dp', ability: 'Lightning Rod', nature: 'Jolly', moves: ['Thunder Punch', 'Brick Break', 'Knock Off', 'Quick Attack'], source: DESIGN },
    { mega: 'Raichu-Mega-Y', tier: 'dp', ability: 'Lightning Rod', nature: 'Timid', moves: ['Thunderbolt', 'Focus Blast', 'Grass Knot', 'Nasty Plot'], source: DESIGN },
    { mega: 'Staraptor-Mega', tier: 'dp', ability: 'Intimidate', nature: 'Jolly', moves: ['Brave Bird', 'Close Combat', 'Quick Attack', 'Roost'], source: DESIGN },
    { mega: 'Scolipede-Mega', tier: 'dp', ability: 'Poison Point', nature: 'Adamant', moves: ['Megahorn', 'Poison Jab', 'Earthquake', 'Swords Dance'], source: DESIGN },
    { mega: 'Drampa-Mega', tier: 'dp', ability: 'Berserk', nature: 'Modest', moves: ['Dragon Pulse', 'Hyper Voice', 'Flamethrower', 'Roost'], source: DESIGN },
    { mega: 'Scovillain-Mega', tier: 'dp', ability: 'Chlorophyll', nature: 'Modest', moves: ['Flamethrower', 'Energy Ball', 'Will-O-Wisp', 'Leech Seed'], source: DESIGN },
    { mega: 'Scrafty-Mega', tier: 'dp', ability: 'Intimidate', nature: 'Adamant', moves: ['Drain Punch', 'Knock Off', 'Bulk Up', 'Ice Punch'], source: DESIGN },
    { mega: 'Victreebel-Mega', tier: 'dp', ability: 'Chlorophyll', nature: 'Modest', moves: ['Sludge Bomb', 'Energy Ball', 'Sleep Powder', 'Weather Ball'], source: DESIGN },
    { mega: 'Slowbro-Mega', tier: 'dp', ability: 'Regenerator', nature: 'Bold', moves: ['Body Press', 'Iron Defense', 'Scald', 'Slack Off'], source: G9M },
    { mega: 'Altaria-Mega', tier: 'dp', ability: 'Natural Cure', nature: 'Adamant', moves: ['Dragon Dance', 'Roost', 'Earthquake', 'Double-Edge'], source: G9M },

    // ── platinum: Wed/Thu, BST 591–610 ────────────────────────────────────
    { mega: 'Abomasnow-Mega', tier: 'platinum', ability: 'Snow Warning', nature: 'Naughty', moves: ['Ice Shard', 'Blizzard', 'Earthquake', 'Wood Hammer'], source: G9M },
    { mega: 'Dragalge-Mega', tier: 'platinum', ability: 'Poison Point', nature: 'Modest', moves: ['Sludge Bomb', 'Dragon Pulse', 'Focus Blast', 'Toxic Spikes'], source: DESIGN },
    { mega: 'Pinsir-Mega', tier: 'platinum', ability: 'Moxie', nature: 'Jolly', moves: ['Double-Edge', 'Quick Attack', 'Close Combat', 'Swords Dance'], source: DESIGN }, // G7R, Double-Edge for Return
    { mega: 'Scizor-Mega', tier: 'platinum', ability: 'Technician', nature: 'Adamant', moves: ['Bullet Punch', 'Knock Off', 'Swords Dance', 'Roost'], source: DESIGN }, // G9M without U-turn and Defog
    { mega: 'Heracross-Mega', tier: 'platinum', ability: 'Moxie', nature: 'Jolly', moves: ['Pin Missile', 'Knock Off', 'Rock Blast', 'Close Combat'], source: G9M },
    { mega: 'Houndoom-Mega', tier: 'platinum', ability: 'Flash Fire', nature: 'Timid', moves: ['Nasty Plot', 'Taunt', 'Dark Pulse', 'Fire Blast'], source: G9M },
    { mega: 'Barbaracle-Mega', tier: 'platinum', ability: 'Tough Claws', nature: 'Adamant', moves: ['Shell Smash', 'Stone Edge', 'Cross Chop', 'Liquidation'], source: DESIGN },
    { mega: 'Hawlucha-Mega', tier: 'platinum', ability: 'Unburden', nature: 'Jolly', moves: ['Swords Dance', 'High Jump Kick', 'Brave Bird', 'Roost'], source: DESIGN },
    { mega: 'Pyroar-Mega', tier: 'platinum', ability: 'Unnerve', nature: 'Timid', moves: ['Flamethrower', 'Hyper Voice', 'Dark Pulse', 'Work Up'], source: DESIGN },
    { mega: 'Excadrill-Mega', tier: 'platinum', ability: 'Mold Breaker', nature: 'Jolly', moves: ['Earthquake', 'Iron Head', 'Rock Slide', 'Swords Dance'], source: DESIGN },
    { mega: 'Ampharos-Mega', tier: 'platinum', ability: 'Static', nature: 'Modest', moves: ['Thunderbolt', 'Dragon Pulse', 'Focus Blast', 'Agility'], source: DESIGN }, // G9M with Agility for Volt Switch
    { mega: 'Steelix-Mega', tier: 'platinum', ability: 'Sturdy', nature: 'Impish', moves: ['Stealth Rock', 'Earthquake', 'Heavy Slam', 'Toxic'], source: G7R },

    // ── rematch: Fri/Sat, BST 611–640, plus Mawile and Medicham ───────────
    { mega: 'Mawile-Mega', tier: 'rematch', ability: 'Intimidate', nature: 'Adamant', moves: ['Play Rough', 'Iron Head', 'Sucker Punch', 'Swords Dance'], source: DESIGN }, // G7R with Sucker Punch for Knock Off
    { mega: 'Medicham-Mega', tier: 'rematch', ability: 'Pure Power', nature: 'Jolly', moves: ['Close Combat', 'Zen Headbutt', 'Ice Punch', 'Bullet Punch'], source: DESIGN }, // G9M, Ice Punch and Bullet Punch for Poison Jab and Trailblaze
    { mega: 'Aerodactyl-Mega', tier: 'rematch', ability: 'Unnerve', nature: 'Jolly', moves: ['Stone Edge', 'Honeclaws', 'Roost', 'Earthquake'], source: G7R },
    { mega: 'Eelektross-Mega', tier: 'rematch', ability: 'Levitate', nature: 'Modest', moves: ['Thunderbolt', 'Flamethrower', 'Giga Drain', 'Dragon Pulse'], source: DESIGN },
    { mega: 'Gardevoir-Mega', tier: 'rematch', ability: 'Trace', nature: 'Timid', moves: ['Calm Mind', 'Hyper Voice', 'Psyshock', 'Mystical Fire'], source: G9M },
    { mega: 'Gallade-Mega', tier: 'rematch', ability: 'Justified', nature: 'Jolly', moves: ['Close Combat', 'Zen Headbutt', 'Swords Dance', 'Knock Off'], source: G9M },
    { mega: 'Starmie-Mega', tier: 'rematch', ability: 'Natural Cure', nature: 'Jolly', moves: ['Waterfall', 'Psycho Cut', 'Rapid Spin', 'Recover'], source: DESIGN },
    { mega: 'Chandelure-Mega', tier: 'rematch', ability: 'Flash Fire', nature: 'Timid', moves: ['Shadow Ball', 'Flamethrower', 'Energy Ball', 'Calm Mind'], source: DESIGN },
    { mega: 'Venusaur-Mega', tier: 'rematch', ability: 'Chlorophyll', nature: 'Bold', moves: ['Synthesis', 'Sludge Bomb', 'Earth Power', 'Giga Drain'], source: G9M },
    { mega: 'Meganium-Mega', tier: 'rematch', ability: 'Overgrow', nature: 'Modest', moves: ['Solar Beam', 'Weather Ball', 'Synthesis', 'Leech Seed'], source: DESIGN },
    { mega: 'Glimmora-Mega', tier: 'rematch', ability: 'Toxic Debris', nature: 'Modest', moves: ['Power Gem', 'Sludge Wave', 'Earth Power', 'Stealth Rock'], source: DESIGN },
    { mega: 'Emboar-Mega', tier: 'rematch', ability: 'Reckless', nature: 'Adamant', moves: ['Flare Blitz', 'Close Combat', 'Knock Off', 'Earthquake'], source: DESIGN },
    { mega: 'Feraligatr-Mega', tier: 'rematch', ability: 'Sheer Force', nature: 'Adamant', moves: ['Dragon Dance', 'Waterfall', 'Body Slam', 'Ice Fang'], source: DESIGN },
    { mega: 'Sceptile-Mega', tier: 'rematch', ability: 'Overgrow', nature: 'Timid', moves: ['Leaf Storm', 'Dragon Pulse', 'Focus Blast', 'Giga Drain'], source: DESIGN }, // G9M with Giga Drain for Earthquake
    { mega: 'Aggron-Mega', tier: 'rematch', ability: 'Sturdy', nature: 'Impish', moves: ['Heavy Slam', 'Earthquake', 'Stone Edge', 'Roar'], source: G7R },
    { mega: 'Chesnaught-Mega', tier: 'rematch', ability: 'Bulletproof', nature: 'Adamant', moves: ['Wood Hammer', 'Drain Punch', 'Bulk Up', 'Spiky Shield'], source: DESIGN },
    { mega: 'Greninja-Mega', tier: 'rematch', ability: 'Protean', nature: 'Timid', moves: ['Hydro Pump', 'Dark Pulse', 'Ice Beam', 'Grass Knot'], source: DESIGN },
    { mega: 'Charizard-Mega-X', tier: 'rematch', ability: 'Blaze', nature: 'Jolly', moves: ['Dragon Dance', 'Dragon Claw', 'Flare Blitz', 'Thunder Punch'], source: G9M },
    { mega: 'Charizard-Mega-Y', tier: 'rematch', ability: 'Blaze', nature: 'Timid', moves: ['Air Slash', 'Fire Blast', 'Roost', 'Solar Beam'], source: G7R },
    { mega: 'Delphox-Mega', tier: 'rematch', ability: 'Blaze', nature: 'Timid', moves: ['Mystical Fire', 'Psyshock', 'Nasty Plot', 'Grass Knot'], source: DESIGN },
    { mega: 'Swampert-Mega', tier: 'rematch', ability: 'Torrent', nature: 'Adamant', moves: ['Rain Dance', 'Liquidation', 'Earthquake', 'Ice Punch'], source: DESIGN }, // G9M with Ice Punch for Poison Jab
    { mega: 'Gyarados-Mega', tier: 'rematch', ability: 'Intimidate', nature: 'Jolly', moves: ['Dragon Dance', 'Waterfall', 'Crunch', 'Earthquake'], source: DESIGN }, // G9M with Earthquake for Substitute
];

/** Megas the band admits that are left out on purpose, and why. */
export const EXCLUDED_MEGAS = {
    'Golisopod-Mega': 'Emergency Exit drags the ace out at half HP.',
};

/**
 * Sunday's Mega, always (Enzo, 2026-12-19): Steven's own, with its canonical
 * ORAS moves — Meteor Mash, Hammer Arm, Iron Defense, Agility — strong, with
 * coverage holes on purpose (no Earthquake, no Ice Punch). It is outside the
 * fair band (BST 700, Uber in National Dex): it is the week's boss, and its
 * "not too much" is the set and the calibration of Sunday's profile.
 */
export const SUNDAY_MEGA = {
    mega: 'Metagross-Mega',
    tier: 'world',
    ability: 'Clear Body',
    nature: 'Jolly',
    evs: '4 HP / 252 Atk / 252 Spe',
    moves: ['Meteor Mash', 'Hammer Arm', 'Iron Defense', 'Agility'],
    source: 'oras:steven',
};
