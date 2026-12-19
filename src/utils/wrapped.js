/**
 * PokemonBuilder Wrapped (2026-12-03, Enzo: "similar ao Spotify Wrapped… com o
 * mascote super interativo que apareça para todos os users, com animações
 * fluidas de story… mostrando os dados do ano… e modelo de compartilhar em
 * redes e story, permitindo download").
 *
 * The trainer's year told as a story: a handful of slides, each one figure
 * and one scene, then a poster to share. Pure: facts in (what the stores
 * already know — useTrainerBadges' stats, the saved teams, the rewards
 * record), the story out. The view never re-derives a figure, a rank or an
 * archetype; the share image draws exactly the summary this returns.
 *
 * Every trainer gets one, a guest included: a slide with nothing to say is
 * left out instead of showing a zero, and the story always has its intro,
 * the archetype and the poster.
 */
import { CHAMPION_IDS } from './challengeChampions';

/** Dec 1 → Jan 15: the season the Home invites to the year's story. */
export const WRAPPED_OPENS = { month: 11, day: 1 };   // December (0-based month)
export const WRAPPED_CLOSES = { month: 0, day: 15 };  // January 15, inclusive

/**
 * The year a story tells, and whether the season is open (the Home's
 * invitation). January's first fortnight still looks back on the year that
 * just ended; the rest of the year the page tells the year so far.
 * @param {Date|number} now
 */
export function wrappedSeason(now = new Date()) {
    const date = new Date(now);
    const month = date.getMonth();
    const day = date.getDate();
    const inJanuaryTail = month === WRAPPED_CLOSES.month && day <= WRAPPED_CLOSES.day;
    const inDecember = month === WRAPPED_OPENS.month && day >= WRAPPED_OPENS.day;
    return {
        year: inJanuaryTail ? date.getFullYear() - 1 : date.getFullYear(),
        open: inDecember || inJanuaryTail,
    };
}

/** The device key that remembers the story was watched to its poster, per year. */
export const wrappedSeenKey = (year) => `ptb:wrappedSeen:${year}`;

// ── Pieces ─────────────────────────────────────────────────────────────────

const num = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);

const yearOf = (stamp) => {
    if (stamp == null) return null;
    const ms = typeof stamp === 'number'
        ? stamp
        : typeof stamp === 'string'
            ? Date.parse(stamp)
            : typeof stamp?.toMillis === 'function'
                ? stamp.toMillis()
                : Number.isFinite(stamp?.seconds) ? stamp.seconds * 1000 : NaN;
    return Number.isFinite(ms) ? new Date(ms).getFullYear() : null;
};

/** A record with no date counts (it predates the stamp); a dated one counts in its own year. */
export const inYear = (stamp, year) => {
    const y = yearOf(stamp);
    return y === null || y === year;
};

/** The saved teams the year touched: edited (or, with no stamp, kept) that year. */
export const teamsOfYear = (teams = [], year) => (Array.isArray(teams) ? teams : [])
    .filter((team) => team && inYear(team.updatedAt ?? team.createdAt, year));

const membersOf = (team) => (Array.isArray(team?.pokemons) ? team.pokemons : [])
    .filter((p) => p && Number.isInteger(Number(p.id)) && Number(p.id) > 0);

/** How much each place a Pokémon appears in says about the trainer. */
export const PICK_WEIGHTS = { team: 3, currentTeam: 2, partner: 2, favorite: 1 };

/**
 * The trainer's Pokémon of the year, ranked: a slot in a saved team weighs
 * most, then the team on the bench and the Home's partner, then a favourite.
 * Ties go to the lower Pokédex number, so the order never flickers.
 *
 * @param {{teams?: object[], currentTeam?: object[], favorites?: Iterable<number>, partnerId?: ?number,
 *          index?: Map<number, {name: string, types: string[]}>}} facts
 * @returns {Array<{id: number, name: string, types: string[], score: number, teams: number}>}
 */
export function topPokemon({ teams = [], currentTeam = [], favorites = [], partnerId = null, index = new Map() } = {}, max = 5) {
    const rows = new Map();
    const add = (raw, weight, inTeam = false) => {
        const id = Number(raw?.id ?? raw);
        if (!Number.isInteger(id) || id <= 0) return;
        const known = index.get(id);
        const row = rows.get(id) || {
            id,
            name: raw?.name || known?.name || '',
            types: (Array.isArray(raw?.types) && raw.types.length ? raw.types : known?.types) || [],
            score: 0,
            teams: 0,
        };
        if (!row.name && raw?.name) row.name = raw.name;
        if (!row.types.length && Array.isArray(raw?.types)) row.types = raw.types;
        row.score += weight;
        if (inTeam) row.teams += 1;
        rows.set(id, row);
    };
    for (const team of teams) {
        // One slot per species per team: a team of two Garchomp still says "one team".
        const seen = new Set();
        for (const member of membersOf(team)) {
            const id = Number(member.id);
            if (seen.has(id)) continue;
            seen.add(id);
            add(member, PICK_WEIGHTS.team, true);
        }
    }
    for (const member of (Array.isArray(currentTeam) ? currentTeam : [])) add(member, PICK_WEIGHTS.currentTeam);
    if (partnerId) add(partnerId, PICK_WEIGHTS.partner);
    for (const id of favorites || []) add(id, PICK_WEIGHTS.favorite);
    return [...rows.values()]
        .filter((row) => row.name)
        .sort((a, b) => b.score - a.score || a.id - b.id)
        .slice(0, max);
}

/**
 * The type the trainer's teams speak most — the year's "genre". Counts every
 * member of the year's teams (and the bench) once per type it has.
 * @returns {null | {type: string, members: number, total: number, share: number, runnerUp: ?string}}
 */
export function topType({ teams = [], currentTeam = [], index = new Map() } = {}) {
    const counts = new Map();
    let total = 0;
    const members = [...teams.flatMap(membersOf), ...(Array.isArray(currentTeam) ? currentTeam : [])];
    for (const member of members) {
        const types = (Array.isArray(member?.types) && member.types.length ? member.types : index.get(Number(member?.id))?.types) || [];
        if (!types.length) continue;
        total += 1;
        for (const type of new Set(types.map((t) => String(t).toLowerCase()))) counts.set(type, (counts.get(type) || 0) + 1);
    }
    if (!total) return null;
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const [type, n] = ranked[0];
    return { type, members: n, total, share: Math.round((n / total) * 100), runnerUp: ranked[1]?.[0] || null };
}

/**
 * The trainer's archetype — the "listening personality" of the year, told in
 * the franchise's terms. Each one is scored from what the trainer actually
 * did; the highest wins, the order below breaks a tie, and a year with
 * almost nothing in it is the Rookie's (a promise, not a verdict).
 */
export const ARCHETYPES = {
    champion: { id: 'champion', art: 445, tone: 'dragon', mood: 'orgulhoso', pose: 'campeao' },
    strategist: { id: 'strategist', art: 376, tone: 'steel', mood: 'confiante', pose: 'analisando' },
    puzzler: { id: 'puzzler', art: 65, tone: 'psychic', mood: 'concentrado', pose: 'investigando' },
    loyal: { id: 'loyal', art: 59, tone: 'fire', mood: 'radiante', pose: 'segurandoChama' },
    collector: { id: 'collector', art: 133, tone: 'normal', mood: 'apaixonado', pose: 'lendoPokedex' },
    rookie: { id: 'rookie', art: 175, tone: 'fairy', mood: 'animado', pose: 'acenando' },
};
const ARCHETYPE_ORDER = ['champion', 'strategist', 'puzzler', 'loyal', 'collector'];
const ROOKIE_BELOW = 6;

export function archetypeScores(figures) {
    const f = figures || {};
    return {
        champion: num(f.challengeWins) * 4 + num(f.flawlessWins) * 2,
        strategist: num(f.teams) * 4 + num(f.battles) * 2,
        puzzler: num(f.puzzleWins) * 2 + num(f.quizzes) * 2 + num(f.perfectQuizzes) * 2 + num(f.fullDays) * 3,
        loyal: num(f.bestStreak) * 2 + Math.floor(num(f.activeDays) / 2),
        collector: num(f.favorites) + Math.floor(num(f.dexCaught) / 10),
    };
}

export function pickArchetype(figures) {
    const scores = archetypeScores(figures);
    let best = null;
    for (const id of ARCHETYPE_ORDER) {
        if (!best || scores[id] > scores[best]) best = id;
    }
    return scores[best] < ROOKIE_BELOW ? ARCHETYPES.rookie : ARCHETYPES[best];
}

/**
 * What the days say about the trainer, in words — never a rank against
 * others (the app has no such distribution to quote; a "top 5%" would be
 * invented).
 */
export const DAYS_TIERS = [[200, 'legend'], [60, 'regular'], [30, 'frequent'], [10, 'visitor']];
export const daysTier = (activeDays) => {
    const days = num(activeDays);
    return DAYS_TIERS.find(([min]) => days >= min)?.[1] || null;
};

// ── The story ──────────────────────────────────────────────────────────────

/** How long a slide holds before the story moves on (ms). The poster waits for the trainer. */
export const SLIDE_MS = {
    intro: 5200,
    days: 6400,
    champion: 6400,
    games: 6400,
    teams: 6000,
    pokemon: 7600,
    type: 6400,
    level: 6000,
    archetype: 8000,
    summary: Infinity,
};

/**
 * The figures of the year, from the facts the stores hold. Exported for the
 * tests and for the poster; `buildWrapped` is what views call.
 */
export function wrappedFigures(facts = {}, year) {
    const stats = facts.stats || {};
    const challenge = stats.challenge || {};
    const teams = teamsOfYear(facts.savedTeams, year);
    const quizRuns = (Array.isArray(facts.quizRuns) ? facts.quizRuns : []).filter((run) => run && inYear(run.updatedAt, year));
    const completedRuns = quizRuns.filter((r) => r.isComplete || (r.totalCount > 0 && r.bestFound >= r.totalCount));
    const quizzes = quizRuns.length ? completedRuns.length : num(stats.completedQuizzesCount);
    const perfectQuizzes = quizRuns.length
        ? completedRuns.filter((r) => r.bestAccuracy === 100).length
        : num(stats.perfectQuizzesCount);
    const favorites = facts.favorites ? [...facts.favorites] : [];
    return {
        activeDays: num(stats.activeDays),
        bestStreak: num(stats.bestStreak),
        currentStreak: num(stats.currentStreak),
        checkins: num(facts.checkins),
        challengeWins: num(challenge.wins),
        winsBy: Object.fromEntries(CHAMPION_IDS.map((id) => [id, num(challenge.winsBy?.[id])])),
        flawlessWins: num(challenge.flawlessWins),
        sweepDays: num(challenge.sweepDays),
        puzzleWins: num(stats.pokepuzzleWins),
        quizzes,
        perfectQuizzes,
        fullDays: num(facts.fullDays),
        teams: teams.length,
        favorites: favorites.length,
        battles: num(facts.battles),
        friends: num(facts.friends),
        forumMessages: num(stats.forumMessages),
        dexCaught: num(facts.dexCaught),
        level: Math.max(1, num(facts.level)),
        badges: num(facts.badges),
        badgesTotal: num(facts.badgesTotal),
    };
}

/**
 * The year as a story.
 *
 * @param {object} facts
 *   stats        useTrainerBadges().stats
 *   savedTeams   useFirestoreTeamsStore().savedTeams
 *   currentTeam  the team on the bench (members)
 *   favorites    Iterable of Pokédex ids
 *   partnerId    the Home's greeting Pokémon
 *   quizRuns     generation + category runs (with updatedAt), optional
 *   level, badges, badgesTotal, checkins, fullDays, battles, friends, dexCaught
 *   name         the trainer's display name (may be empty)
 *   index        Map id → {name, types} from the Pokédex index (optional)
 * @param {{year: number}} opts
 */
export function buildWrapped(facts = {}, { year } = {}) {
    const index = facts.index instanceof Map ? facts.index : new Map();
    const figures = wrappedFigures(facts, year);
    const teams = teamsOfYear(facts.savedTeams, year);
    const pokemon = topPokemon({
        teams,
        currentTeam: facts.currentTeam,
        favorites: facts.favorites,
        partnerId: facts.partnerId,
        index,
    });
    const type = topType({ teams, currentTeam: facts.currentTeam, index });
    const archetype = pickArchetype(figures);

    const slides = [{ id: 'intro', mood: 'animado', pose: 'acenando', play: 'jump', data: { year, name: facts.name || '' } }];

    if (figures.activeDays > 0) {
        slides.push({
            id: 'days',
            mood: figures.bestStreak >= 7 ? 'radiante' : 'feliz',
            pose: figures.bestStreak > 0 ? 'segurandoChama' : 'parado',
            play: 'hop',
            data: {
                activeDays: figures.activeDays,
                bestStreak: figures.bestStreak,
                checkins: figures.checkins,
                tier: daysTier(figures.activeDays),
            },
        });
    }
    if (figures.challengeWins > 0) {
        slides.push({
            id: 'champion',
            mood: 'orgulhoso',
            pose: 'campeao',
            play: 'celebrate',
            data: {
                wins: figures.challengeWins,
                winsBy: figures.winsBy,
                flawless: figures.flawlessWins,
                sweepDays: figures.sweepDays,
            },
        });
    }
    if (figures.puzzleWins + figures.quizzes + figures.fullDays > 0) {
        slides.push({
            id: 'games',
            mood: 'empolgado',
            pose: 'lancandoPokebola',
            play: 'spin',
            data: {
                puzzleWins: figures.puzzleWins,
                quizzes: figures.quizzes,
                perfectQuizzes: figures.perfectQuizzes,
                fullDays: figures.fullDays,
            },
        });
    }
    if (figures.teams > 0) {
        slides.push({
            id: 'teams',
            mood: 'confiante',
            pose: 'analisando',
            play: 'nod',
            data: { teams: figures.teams, favorites: figures.favorites, battles: figures.battles },
        });
    }
    if (pokemon.length) {
        slides.push({
            id: 'pokemon',
            mood: 'surpreso',
            pose: 'apontando',
            play: 'jump',
            tone: pokemon[0].types[0] || null,
            data: { top: pokemon },
        });
    }
    if (type) {
        slides.push({ id: 'type', mood: 'brilhando', pose: 'comemorando', play: 'spin', tone: type.type, data: type });
    }
    slides.push({
        id: 'level',
        mood: 'determinado',
        pose: 'segurandoInsignia',
        play: 'hop',
        data: { level: figures.level, badges: figures.badges, badgesTotal: figures.badgesTotal },
    });
    slides.push({ id: 'archetype', mood: archetype.mood, pose: archetype.pose, play: 'celebrate', tone: archetype.tone, data: { archetype } });
    slides.push({ id: 'summary', mood: 'radiante', pose: 'comemorando', play: 'celebrate', tone: archetype.tone, data: {} });

    return {
        year,
        name: facts.name || '',
        figures,
        archetype,
        pokemon,
        type,
        slides: slides.map((slide) => ({ ...slide, ms: SLIDE_MS[slide.id] })),
    };
}

/**
 * The poster's four figures: the ones the year has, most telling first.
 * Always four rows so the poster keeps its grid; a quiet year shows level
 * and badges instead of zeros.
 */
export function posterFigures(wrapped) {
    const f = wrapped?.figures || {};
    const candidates = [
        ['activeDays', f.activeDays],
        ['bestStreak', f.bestStreak],
        ['challengeWins', f.challengeWins],
        ['puzzleWins', f.puzzleWins],
        ['quizzes', f.quizzes],
        ['teams', f.teams],
        ['fullDays', f.fullDays],
        ['level', f.level],
        ['badges', f.badges],
    ];
    const picked = candidates.filter(([, value]) => value > 0).slice(0, 4);
    for (const fallback of ['level', 'badges', 'favorites', 'activeDays']) {
        if (picked.length >= 4) break;
        if (!picked.some(([key]) => key === fallback)) picked.push([fallback, f[fallback] || 0]);
    }
    return picked.slice(0, 4).map(([key, value]) => ({ key, value }));
}

// ── The poster as an image ─────────────────────────────────────────────────

/** Instagram/TikTok story (9:16) and feed post (4:5). */
export const WRAPPED_IMAGE = {
    story: { width: 1080, height: 1920 },
    post: { width: 1080, height: 1350 },
};

/**
 * Where each band of the poster goes, per format. The bands never overlap
 * (asserted by the test): head, the archetype's art, the name, the top five,
 * the four figures, the footer.
 */
export function wrappedImageLayout(format = 'story') {
    const { width, height } = WRAPPED_IMAGE[format] || WRAPPED_IMAGE.story;
    const pad = 72;
    const story = format !== 'post';
    const head = { top: pad, height: story ? 150 : 120 };
    const art = { top: head.top + head.height + (story ? 30 : 10), size: story ? 520 : 360 };
    const title = { top: art.top + art.size + (story ? 24 : 12), height: story ? 170 : 130 };
    const columns = { top: title.top + title.height + (story ? 40 : 24), height: story ? 520 : 400 };
    const footer = { top: height - pad - 70, height: 70 };
    return {
        width,
        height,
        pad,
        head,
        art: { ...art, x: (width - art.size) / 2 },
        title,
        columns: { ...columns, left: pad, mid: width / 2 + 12, right: width - pad, rowH: columns.height / 5 },
        footer,
    };
}

export const wrappedFileName = (year, format = 'story') => `pokemonbuilder-wrapped-${year}${format === 'post' ? '-post' : ''}.png`;

/** The words that travel with the picture — figures and the archetype, never another trainer's anything. */
export function wrappedPostText(t, wrapped) {
    const archetype = t(`wrapped.archetypes.${wrapped.archetype.id}.name`);
    const top = wrapped.pokemon[0]?.name;
    return top
        ? t('wrapped.share.postWithTop', { year: wrapped.year, archetype, pokemon: top })
        : t('wrapped.share.post', { year: wrapped.year, archetype });
}

/** Display name for a Pokédex slug (`mr-mime` → `Mr Mime`). */
export const pokemonLabel = (name = '') => String(name)
    .split('-')
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ');
