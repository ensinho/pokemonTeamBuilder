/**
 * Pokémon Boundless Black 2 for the Gyms page: reads the boss pages of
 * boundlessblack2wiki.com and writes the game into public/data/gym-leaders.json
 * (every other game in the file is left exactly as it is).
 *
 *   node scripts/build-boundless-gyms.mjs            # fetch and write
 *   node scripts/build-boundless-gyms.mjs --from dir # read saved <slug>.html files
 *
 * The rosters are the Normal difficulty; each leader's note says how the levels
 * move on Easy and Challenge. Anything the site's own dexes do not know (a
 * species, move, ability or item) stops the build, so a wiki change never ships
 * a name the app cannot resolve.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const SITE = 'https://boundlessblack2wiki.com';
const DATA = path.resolve('public/data');
const GAME_KEY = 'boundless-black-2';

const gym = (name, slug, gymName, city, badge, type, levelCap) => ({ name, slug, gym: gymName, city, badge, type, levelCap });
const league = (name, slug, type) => ({ name, slug, gym: 'Elite Four', city: 'Pokémon League', type, levelCap: 74 });
const johto = (name, slug, city, type) => ({ name, slug, gym: `${city.replace(/ (City|Town)$/, '')} Gym`, city, type, chapter: 'Johto' });
const plateau = (name, slug, type, extra = {}) => ({ name, slug, gym: 'Elite Four', city: 'Indigo Plateau', type, chapter: 'Johto', ...extra });

// Level caps: /guides/level-caps/ (it lists none after the Champion).
const LEADERS = [
    gym('Cheren', 'leader-cheren-aspertia-gym', 'Aspertia Gym', 'Aspertia City', 'Basic Badge', 'normal', 15),
    gym('Roxie', 'leader-roxie-virbank-gym', 'Virbank Gym', 'Virbank City', 'Toxic Badge', 'poison', 21),
    gym('Burgh', 'leader-burgh-castelia-gym', 'Castelia Gym', 'Castelia City', 'Insect Badge', 'bug', 28),
    gym('Elesa', 'leader-elesa-nimbasa-gym', 'Nimbasa Gym', 'Nimbasa City', 'Bolt Badge', 'electric', 34),
    gym('Clay', 'leader-clay-driftveil-gym', 'Driftveil Gym', 'Driftveil City', 'Quake Badge', 'ground', 38),
    gym('Skyla', 'leader-skyla-mistralton-gym', 'Mistralton Gym', 'Mistralton City', 'Jet Badge', 'flying', 45),
    gym('Drayden', 'leader-drayden-opelucid-gym', 'Opelucid Gym', 'Opelucid City', 'Legend Badge', 'dragon', 53),
    gym('Marlon', 'leader-marlon-humilau-gym', 'Humilau Gym', 'Humilau City', 'Wave Badge', 'water', 58),
    league('Shauntal', 'elite-four-shauntal-pokemon-league', 'ghost'),
    league('Grimsley', 'elite-four-grimsley-pokemon-league', 'dark'),
    league('Caitlin', 'elite-four-caitlin-pokemon-league', 'psychic'),
    league('Marshal', 'elite-four-marshal-pokemon-league', 'fighting'),
    { ...league('Iris', 'champion-iris-pokemon-league', 'dragon'), gym: 'Champion' },
    johto('Falkner', 'leader-falkner-violet-city', 'Violet City', 'flying'),
    johto('Bugsy', 'leader-bugsy-azalea-town', 'Azalea Town', 'bug'),
    johto('Whitney', 'leader-whitney-goldenrod-city', 'Goldenrod City', 'normal'),
    johto('Morty', 'leader-morty-ecruteak-city', 'Ecruteak City', 'ghost'),
    johto('Chuck', 'leader-chuck-cianwood-city', 'Cianwood City', 'fighting'),
    johto('Jasmine', 'leader-jasmine-olivine-city', 'Olivine City', 'steel'),
    johto('Pryce', 'leader-pryce-mahogany-town', 'Mahogany Town', 'ice'),
    johto('Clair', 'leader-clair-blackthorn-city', 'Blackthorn City', 'dragon'),
    plateau('Will', 'elite-four-will-indigo-plateau', 'psychic'),
    plateau('Koga', 'elite-four-koga-indigo-plateau', 'poison'),
    plateau('Bruno', 'elite-four-bruno-indigo-plateau', 'fighting'),
    plateau('Karen', 'elite-four-karen-indigo-plateau', 'dark'),
    plateau('Lance', 'champion-lance-indigo-plateau', 'dragon', { gym: 'Champion' }),
];

// The wiki keeps the games' Gen 5 spellings.
const ALIASES = {
    'Hi Jump Kick': 'High Jump Kick',
    Compoundeyes: 'Compound Eyes',
    BlackGlasses: 'Black Glasses',
};
// The hack's own Gigantamax stone: shown as the wiki names it.
const HACK_ITEMS = ['machampiteg'];

const toId = (name) => String(name).toLowerCase().replace(/[^a-z0-9]/g, '');
const slugify = (name) => name.toLowerCase().trim().replace(/[.'’:]/g, '').replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
const decode = (s) => s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&eacute;/g, 'é').replace(/&amp;/g, '&');
const text = (html) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

/** Every name-like string in a baked list, as Showdown ids. */
const idsOf = (data) => {
    const ids = new Set();
    const walk = (value) => {
        if (Array.isArray(value)) value.forEach(walk);
        else if (value && typeof value === 'object') Object.entries(value).forEach(([key, v]) => { ids.add(toId(key)); walk(v); });
        else if (typeof value === 'string' && value.length < 40) ids.add(toId(value));
    };
    walk(data);
    return ids;
};

/** Every team of a battle page: `[{ modes, members }]`. */
function parsePage(html) {
    return [...html.matchAll(/<section[^>]*data-battle-team[^>]*data-modes="([^"]*)"[\s\S]*?<\/section>/g)].map(([section, modes]) => ({
        modes: modes.split(' '),
        members: section.split(/<li class="record battle-member"/).slice(1).map((li) => {
            const fact = (label) => li.match(new RegExp(`<dt>${label}</dt><dd>([\\s\\S]*?)</dd></div>`))?.[1] ?? '';
            const item = text(fact('Held item'));
            const ability = text(fact('Abilities'));
            return {
                name: text(li.match(/<h3>([\s\S]*?)<\/h3>/)[1]),
                levels: JSON.parse(decode(li.match(/data-level-values="([^"]*)"/)[1])),
                ability: ability === 'Unlisted' ? '' : ability,
                item: item === 'Unlisted' ? '' : item,
                moves: [...fact('Moves').matchAll(/<li><a[^>]*>([^<]*)<\/a><span class="type-badge" data-type="([^"]*)"/g)]
                    .map((m) => ({ name: decode(m[1]), type: m[2] })),
            };
        }),
    }));
}

async function main() {
    const from = process.argv.includes('--from') ? process.argv[process.argv.indexOf('--from') + 1] : null;
    const load = async (slug) => {
        if (from) return readFile(path.join(from, `${slug}.html`), 'utf8');
        const res = await fetch(`${SITE}/battles/${slug}/`);
        if (!res.ok) throw new Error(`${slug}: HTTP ${res.status}`);
        return res.text();
    };
    const readJson = async (file) => JSON.parse(await readFile(path.join(DATA, file), 'utf8'));
    const [gyms, index, dex, abilityList, itemList, megaStones] = await Promise.all(
        ['gym-leaders.json', 'pokemon-index.json', 'battle-dex.json', 'ability-list.json', 'item-list.json', 'mega-stones.json'].map(readJson),
    );
    const lists = {
        move: new Set(Object.keys(dex.moves)),
        ability: idsOf(abilityList),
        item: new Set([...idsOf(itemList), ...idsOf(megaStones), ...HACK_ITEMS]),
    };

    const species = new Set((index.pokemons).map((p) => slugify(p.name)));
    const speciesNames = [...species];
    const known = (slug) => species.has(slug) || speciesNames.some((s) => s.startsWith(`${slug}-`));
    const problems = [];
    const named = (kind, raw, where) => {
        const name = ALIASES[raw] || raw;
        if (!lists[kind].has(toId(name))) problems.push(`${where}: ${kind} "${name}"`);
        return name;
    };

    const leaders = [];
    for (const { slug, ...leader } of LEADERS) {
        const teams = parsePage(await load(slug));
        const normal = teams.find((team) => team.modes.includes('normal'));
        const challenge = teams.find((team) => team.modes.includes('challenge')) || normal;
        if (!normal?.members.length) throw new Error(`${slug}: no Normal team`);
        const team = normal.members.map((mon) => {
            const { name } = mon;
            if (!known(slugify(name))) problems.push(`${leader.name}: species "${name}"`);
            return {
                name,
                level: mon.levels.normal,
                ...(mon.item ? { item: named('item', mon.item, leader.name) } : {}),
                ...(mon.ability ? { ability: named('ability', mon.ability, leader.name) } : {}),
                moves: mon.moves.map((move) => ({ name: named('move', move.name, leader.name), type: move.type })),
            };
        });
        const gap = (mode) => [...new Set(normal.members.map((mon) => Math.abs(mon.levels[mode] - mon.levels.normal)))].sort((a, b) => a - b).join('–');
        const levels = (mode, one, many) => `${gap(mode)} ${gap(mode) === '1' ? one : many}`;
        const roster = (t) => t.members.map((mon) => mon.name).sort().join();
        const changes = roster(normal) !== roster(challenge);
        leaders.push({
            order: leaders.length + 1,
            ...leader,
            sprite: leader.name.toLowerCase(),
            team,
            note: `Normal difficulty. Easy is ${levels('easy', 'level', 'levels')} lower; Challenge ${gap('challenge')} higher${changes ? ', with other Pokémon' : ''}.`,
            notePt: `Dificuldade Normal. No Fácil, ${levels('easy', 'nível', 'níveis')} a menos; no Desafio, ${gap('challenge')} a mais${changes ? ', com outros Pokémon' : ''}.`,
        });
    }
    if (problems.length) {
        console.error(`Names the app does not know:\n${[...new Set(problems)].join('\n')}`);
        process.exit(1);
    }

    const game = {
        key: GAME_KEY,
        label: 'Boundless Black 2',
        kind: 'hackrom',
        region: 'Unova + Johto',
        base: 'Black 2',
        generation: 'generation-v',
        source: 'boundlessblack2wiki.com (game v1.1.0, Normal difficulty; level caps by badge)',
        leaders,
    };
    const at = gyms.games.findIndex((g) => g.key === GAME_KEY);
    if (at >= 0) gyms.games[at] = game; else gyms.games.push(game);
    await writeFile(path.join(DATA, 'gym-leaders.json'), `${JSON.stringify(gyms, null, 2)}\n`);
    console.log(`${GAME_KEY}: ${leaders.length} leaders, ${leaders.reduce((n, l) => n + l.team.length, 0)} Pokémon`);
}

await main();
