import { PATCH_NOTES_VERSION } from './theme';
import { SUPPORT_URL } from './support';

// The release ledger — every version that shipped a "what's new" entry, newest
// first. The modal renders the first one in full (icon, illustration, CTA) and
// the rest as a compact history, which is what "let me re-read the
// announcements" needs: the current release plus what came before it.
//
// The current release takes its number from PATCH_NOTES_VERSION so the two can
// never disagree — that constant is what gates the modal, so it stays the single
// source of truth. `patchNotes.test.js` fails if a release is added without one.
//
// `month` is 'YYYY-MM'; it is formatted per language at render time, so a new
// release needs no new date copy. `visual` and `icon` are looked up in
// PatchNotesModal — the ledger stays data, not JSX.
//
// The current release lays out side by side: the note marked `featured` is the
// large card on the left, the others stack at equal height on the right (one
// column on a phone, featured first). Keep it to one featured note and three
// side notes — the right column divides its height evenly between them. A
// release with no side notes gives the featured card the full width.
//
// `links` (a list from constants/social.js) makes a note a box holding one real
// link per entry.
// **Every current release carries the donation note** (`key: 'buy-me-a-coffee'`,
// `href: SUPPORT_URL`) — a fixed rule set by Enzo on 2026-11-11, enforced by
// patchNotes.test.js. As a side note it takes one of the three slots.
//
// `href` makes a note a link that leaves the site, drawn as a centred card with a
// real button. `thanks: false` drops the thank-you band for a release with
// nothing to thank anyone for.
export const RELEASES = [
    {
        version: PATCH_NOTES_VERSION,
        month: '2026-12',
        // Four requests from the feedback inbox (2026-12-30): the comparison
        // against gym leaders, Boundless Black 2, sorting saved teams, "BST".
        notes: [
            {
                key: 'gym-compare',
                featured: true,
                icon: 'swords',
                visual: 'gymCompare',
                title: 'patchNotes.v132GymTitle',
                description: 'patchNotes.v132GymDesc',
                cta: 'patchNotes.v132GymCta',
                path: '/teams',
            },
            { key: 'boundless-black-2', icon: 'trophy', title: 'patchNotes.v132BoundlessTitle', description: 'patchNotes.v132BoundlessDesc', cta: 'patchNotes.v132BoundlessCta', path: '/gyms?game=boundless-black-2' },
            { key: 'team-sort', icon: 'crown', title: 'patchNotes.v132SortTitle', description: 'patchNotes.v132SortDesc', cta: 'patchNotes.v132SortCta', path: '/teams' },
            // Fixed rule (Enzo, 2026-11-11): every release asks for support.
            { key: 'buy-me-a-coffee', icon: 'coffee', title: 'patchNotes.supportTitle', description: 'patchNotes.supportShort', cta: 'patchNotes.supportCta', href: SUPPORT_URL, prominent: true },
        ],
    },
    {
        version: '1.31.0',
        month: '2026-12',
        thanks: false,
        // Steven and the Mega of the day (2026-12-19): the Champion Challenge's
        // third champion, whose sixth is a different Mega every day
        // (docs/modules/daily_challenge.md, "Steven e a Mega do dia").
        notes: [
            {
                key: 'steven-mega',
                featured: true,
                icon: 'trophy',
                visual: 'stevenMega',
                title: 'patchNotes.v131StevenTitle',
                description: 'patchNotes.v131StevenDesc',
                cta: 'patchNotes.v131StevenCta',
                path: '/challenge?champion=steven',
            },
            // The battle pass (F2): one beat per hit, hold to rush, the rematch
            // in one tap, KO hints Monday to Thursday.
            { key: 'battle-pace', icon: 'swords', title: 'patchNotes.v131PaceTitle', description: 'patchNotes.v131PaceDesc', cta: 'patchNotes.v131PaceCta', path: '/challenge' },
            // Seals on the result and the trainer card; a team built against the Mega.
            { key: 'battle-seals', icon: 'crown', title: 'patchNotes.v131SealsTitle', description: 'patchNotes.v131SealsDesc', cta: 'patchNotes.v131SealsCta', path: '/challenge?champion=steven' },
            // Fixed rule (Enzo, 2026-11-11): every release asks for support.
            { key: 'buy-me-a-coffee', icon: 'coffee', title: 'patchNotes.supportTitle', description: 'patchNotes.supportShort', cta: 'patchNotes.supportCta', href: SUPPORT_URL, prominent: true },
        ],
    },
    {
        version: '1.30.0',
        month: '2026-12',
        thanks: false,
        // PokemonBuilder Wrapped (2026-12-03): the trainer's year as a story,
        // told by the mascot, ending on a poster to share (docs/modules/wrapped.md).
        notes: [
            {
                key: 'wrapped',
                featured: true,
                icon: 'sparkles',
                visual: 'wrapped',
                title: 'patchNotes.v130WrappedTitle',
                description: 'patchNotes.v130WrappedDesc',
                cta: 'patchNotes.v130WrappedCta',
                path: '/wrapped',
            },
            // Fixed rule (Enzo, 2026-11-11): every release asks for support.
            { key: 'buy-me-a-coffee', icon: 'coffee', title: 'patchNotes.supportTitle', description: 'patchNotes.supportShort', cta: 'patchNotes.supportCta', href: SUPPORT_URL, prominent: true },
        ],
    },
    {
        version: '1.29.0',
        month: '2026-12',
        // Heartfelt apology from Enzo (work + university schedule) with an
        // interactive worried-yet-happy mascot greeting the community back.
        thanks: 'patchNotes.v129Thanks',
        mascotApology: true,
        notes: [
            {
                key: 'boxes-dex-tracker',
                featured: true,
                icon: 'archive',
                visual: 'boxesDex',
                title: 'patchNotes.v129BoxesDexTitle',
                description: 'patchNotes.v129BoxesDexDesc',
                cta: 'patchNotes.v129BoxesDexCta',
                path: '/favorites?tab=boxes',
            },
            {
                key: 'showdown-import',
                icon: 'upload',
                title: 'patchNotes.v129ShowdownTitle',
                description: 'patchNotes.v129ShowdownDesc',
                cta: 'patchNotes.v129ShowdownCta',
                path: '/builder',
            },
            {
                key: 'community-fixes',
                icon: 'sparkles',
                title: 'patchNotes.v129FixesTitle',
                description: 'patchNotes.v129FixesDesc',
                cta: 'patchNotes.v129FixesCta',
                path: '/tier-list',
            },
            // Fixed rule (Enzo, 2026-11-11): every release asks for support.
            { key: 'buy-me-a-coffee', icon: 'coffee', title: 'patchNotes.supportTitle', description: 'patchNotes.supportShort', cta: 'patchNotes.supportCta', href: SUPPORT_URL, prominent: true },
        ],
    },
    {
        version: '1.28.0',
        month: '2026-11',
        thanks: false,
        // "Fantasminha de plantão" (2026-11-17): the mascot gets a job (the
        // round and its receipt, the island), a gesture in each of the day's
        // games, and the friends' meadow with the poke.
        notes: [
            {
                key: 'mascot-shift',
                featured: true,
                icon: 'sparkles',
                visual: 'mascotShift',
                title: 'patchNotes.mascotShiftTitle',
                description: 'patchNotes.mascotShiftDesc',
                cta: 'patchNotes.mascotShiftCta',
                path: '/games',
            },
            // A community request (2026-11-23): egg moves an evolved Pokémon keeps
            // from its line, and IVs with a "is a 6×31 worth breeding" verdict.
            { key: 'egg-moves-ivs', icon: 'pokeball', title: 'patchNotes.eggIvsTitle', description: 'patchNotes.eggIvsDesc', cta: 'patchNotes.eggIvsCta', path: '/builder' },
            { key: 'meadow', icon: 'heart', title: 'patchNotes.meadowTitle', description: 'patchNotes.meadowDesc', cta: 'patchNotes.meadowCta', path: '/friends?tab=activity' },
            { key: 'buy-me-a-coffee', icon: 'coffee', title: 'patchNotes.supportTitle', description: 'patchNotes.supportShort', cta: 'patchNotes.supportCta', href: SUPPORT_URL, prominent: true },
        ],
    },
    {
        version: '1.27.0',
        month: '2026-11',
        thanks: false,
        // The games pass (2026-11-15): four games a day and the Jogos page,
        // the forum for the tier list and the quiz, five new tier themes.
        notes: [
            {
                key: 'games-day',
                featured: true,
                icon: 'pokeball',
                visual: 'gamesDay',
                title: 'patchNotes.gamesDayTitle',
                description: 'patchNotes.gamesDayDesc',
                cta: 'patchNotes.gamesDayCta',
                path: '/games',
            },
            { key: 'games-forum', icon: 'message', title: 'patchNotes.gamesForumTitle', description: 'patchNotes.gamesForumDesc', cta: 'patchNotes.gamesForumCta', path: '/feed' },
            { key: 'tier-themes', icon: 'trophy', title: 'patchNotes.tierThemesTitle', description: 'patchNotes.tierThemesDesc', cta: 'patchNotes.tierThemesCta', path: '/tier-list' },
            // Fixed rule (Enzo, 2026-11-11): every release asks for support.
            { key: 'buy-me-a-coffee', icon: 'coffee', title: 'patchNotes.supportTitle', description: 'patchNotes.supportShort', cta: 'patchNotes.supportCta', href: SUPPORT_URL },
        ],
    },
    {
        version: '1.26.0',
        month: '2026-11',
        thanks: false,
        // The tier list (2026-11-15) and nothing else, Enzo's call — beside
        // it the donation card alone, so it keeps the whole column.
        notes: [
            {
                key: 'tier-list',
                featured: true,
                icon: 'trophy',
                visual: 'tierList',
                title: 'patchNotes.tierListTitle',
                description: 'patchNotes.tierListDesc',
                cta: 'patchNotes.tierListCta',
                path: '/tier-list',
            },
            // Fixed rule (Enzo, 2026-11-11): every release asks for support.
            { key: 'buy-me-a-coffee', icon: 'coffee', title: 'patchNotes.supportTitle', description: 'patchNotes.supportShort', cta: 'patchNotes.supportCta', href: SUPPORT_URL },
        ],
    },
    {
        version: '1.25.0',
        month: '2026-11',
        thanks: false,
        // The Home that answers (2026-11-12): the champions' day as 0/2 · 1/2 ·
        // 2/2 per champion, each row a link straight to that battle; the
        // banner's scenes; the Home by what the trainer came for. The CTA lands
        // on the Home itself — that is where it changed.
        notes: [
            {
                key: 'champions-day',
                featured: true,
                icon: 'crown',
                visual: 'championsDay',
                title: 'patchNotes.championsDayTitle',
                description: 'patchNotes.championsDayDesc',
                cta: 'patchNotes.championsDayCta',
                path: '/',
            },
            { key: 'hero-scenes', icon: 'sparkles', title: 'patchNotes.heroScenesTitle', description: 'patchNotes.heroScenesDesc', cta: 'patchNotes.heroScenesCta', path: '/' },
            { key: 'home-personas', icon: 'heart', title: 'patchNotes.homePersonasTitle', description: 'patchNotes.homePersonasDesc', cta: 'patchNotes.homePersonasCta', path: '/' },
            { key: 'buy-me-a-coffee', icon: 'coffee', title: 'patchNotes.supportTitle', description: 'patchNotes.supportShort', cta: 'patchNotes.supportCta', href: SUPPORT_URL },
        ],
    },
    {
        version: '1.24.0',
        month: '2026-11',
        thanks: false,
        // The mascot with a body (2026-11-11): the icon's ghost as a 3D bot,
        // everywhere he was, and now playing along in the games and the forum.
        // The featured visual introduces him gently: the line drawing gives
        // way to the body, which waves once.
        notes: [
            {
                key: 'mascot-3d',
                featured: true,
                icon: 'sparkles',
                visual: 'mascotBot',
                title: 'patchNotes.mascotBotTitle',
                description: 'patchNotes.mascotBotDesc',
                cta: 'patchNotes.mascotBotCta',
                path: '/profile?tab=appearance',
            },
            { key: 'mascot-games', icon: 'puzzle', title: 'patchNotes.mascotGamesTitle', description: 'patchNotes.mascotGamesDesc', cta: 'patchNotes.mascotGamesCta', path: '/pokepuzzle' },
            { key: 'mascot-forum', icon: 'message', title: 'patchNotes.mascotForumTitle', description: 'patchNotes.mascotForumDesc', cta: 'patchNotes.mascotForumCta', path: '/feed' },
            // Fixed rule (Enzo, 2026-11-11): every release asks for support.
            { key: 'buy-me-a-coffee', icon: 'coffee', title: 'patchNotes.supportTitle', description: 'patchNotes.supportShort', cta: 'patchNotes.supportCta', href: SUPPORT_URL },
        ],
    },
    {
        version: '1.23.0',
        month: '2026-11',
        thanks: false,
        // The desktop Pokédex entry rebuilt in the phone's language, and the
        // quick look a battle opens from ⌘K. The CTA lands on an entry, not the
        // list, so the first click shows what changed.
        notes: [
            {
                key: 'pokedex-desktop',
                featured: true,
                icon: 'pokeball',
                visual: 'pokedexDesk',
                title: 'patchNotes.pokedexDeskTitle',
                description: 'patchNotes.pokedexDeskDesc',
                cta: 'patchNotes.pokedexDeskCta',
                path: '/pokemon/445',
            },
            { key: 'battle-quick-look', icon: 'search', title: 'patchNotes.quickLookTitle', description: 'patchNotes.quickLookDesc', cta: 'patchNotes.quickLookCta', path: '/challenge' },
            { key: 'moves-table', icon: 'swords', title: 'patchNotes.movesTableTitle', description: 'patchNotes.movesTableDesc', cta: 'patchNotes.movesTableCta', path: '/pokemon/445?tab=moves' },
            // Fixed rule (Enzo, 2026-11-11): every release asks for support.
            { key: 'buy-me-a-coffee', icon: 'coffee', title: 'patchNotes.supportTitle', description: 'patchNotes.supportShort', cta: 'patchNotes.supportCta', href: SUPPORT_URL },
        ],
    },
    {
        version: '1.22.0',
        month: '2026-11',
        thanks: false,
        notes: [
            { key: 'social-profiles', title: 'patchNotes.socialTitle' },
            { key: 'buy-me-a-coffee', title: 'patchNotes.supportTitle' },
            { key: 'pokemon-center', title: 'patchNotes.centerTitle' },
            { key: 'tera-zmoves', title: 'patchNotes.gimmicksTitle' },
        ],
    },
    {
        version: '1.21.0',
        month: '2026-11',
        thanks: false,
        notes: [
            { key: 'champion-blue', title: 'patchNotes.blueTitle' },
            { key: 'challenge-boards', title: 'patchNotes.boardsTitle' },
            { key: 'challenge-share', title: 'patchNotes.challengeShareTitle' },
        ],
    },
    {
        version: '1.20.0',
        month: '2026-11',
        thanks: false,
        notes: [
            {
                key: 'buy-me-a-coffee',
                featured: true,
                icon: 'coffee',
                visual: 'support',
                title: 'patchNotes.supportTitle',
                description: 'patchNotes.supportBody',
                cta: 'patchNotes.supportCta',
                href: SUPPORT_URL,
            },
        ],
    },
    {
        version: '1.19.0',
        month: '2026-10',
        // Both notes answer feedback sent through the footer: the default thanks.
        notes: [
            {
                key: 'team-compare',
                featured: true,
                icon: 'scale',
                visual: 'compare',
                title: 'patchNotes.compareTitle',
                description: 'patchNotes.compareDesc',
                cta: 'patchNotes.compareCta',
                path: '/teams',
            },
            { key: 'lazarus-gyms', icon: 'trophy', title: 'patchNotes.lazarusTitle', description: 'patchNotes.lazarusDesc', cta: 'patchNotes.lazarusCta', path: '/gyms?game=lazarus' },
        ],
    },
    {
        version: '1.18.0',
        month: '2026-10',
        // Not a suggestion-driven release, so it thanks in its own words.
        thanks: 'patchNotes.brandThanks',
        notes: [
            {
                key: 'pokemonbuilder-brand',
                featured: true,
                icon: 'sparkles',
                visual: 'brand',
                title: 'patchNotes.brandTitle',
                description: 'patchNotes.brandDesc',
                cta: 'patchNotes.brandCta',
                path: '/',
            },
            { key: 'neon-sticker-look', icon: 'flower', title: 'patchNotes.lookTitle', description: 'patchNotes.lookDesc', cta: 'patchNotes.lookCta', path: '/profile?tab=appearance' },
        ],
    },
    {
        version: '1.17.0',
        month: '2026-10',
        notes: [
            {
                key: 'friend-battles-console',
                featured: true,
                icon: 'swords',
                visual: 'versus',
                title: 'patchNotes.versusTitle',
                description: 'patchNotes.versusDesc',
                cta: 'patchNotes.versusCta',
                path: '/battles',
            },
            { key: 'battle-music', icon: 'sparkles', title: 'patchNotes.musicTitle', description: 'patchNotes.musicDesc', cta: 'patchNotes.musicCta', path: '/challenge' },
            { key: 'mega-evolution', icon: 'crown', title: 'patchNotes.megaTitle', description: 'patchNotes.megaDesc', cta: 'patchNotes.challengeCta', path: '/challenge' },
            { key: 'battle-cache', icon: 'key', title: 'patchNotes.battleCacheTitle', description: 'patchNotes.battleCacheDesc', cta: 'patchNotes.battleCacheCta', path: '/battles' },
        ],
    },
    {
        version: '1.16.0',
        month: '2026-10',
        notes: [
            {
                key: 'champion-challenge',
                featured: true,
                icon: 'crown',
                visual: 'challenge',
                title: 'patchNotes.challengeTitle',
                description: 'patchNotes.challengeDesc',
                cta: 'patchNotes.challengeCta',
                path: '/challenge',
            },
        ],
    },
    {
        version: '1.15.0',
        month: '2026-10',
        notes: [
            { key: 'reg-mc', title: 'patchNotes.regMcTitle' },
            { key: 'tournament-win-rates', title: 'patchNotes.tourTitle' },
            { key: 'champions-sets', title: 'patchNotes.champSetsTitle' },
            { key: 'balanced-suggestions', title: 'patchNotes.balanceTitle' },
        ],
    },
    {
        version: '1.14.0',
        month: '2026-10',
        notes: [
            { key: 'pre-fairy-chart', title: 'patchNotes.preFairyTitle' },
            { key: 'account-security', title: 'patchNotes.accountTitle' },
        ],
    },
    {
        version: '1.13.0',
        month: '2026-09',
        notes: [
            { key: 'material-layer', title: 'patchNotes.materialTitle' },
            { key: 'global-search', title: 'patchNotes.searchTitle' },
            { key: 'small-moments', title: 'patchNotes.delightTitle' },
            { key: 'puzzle-tab', title: 'patchNotes.dockTitle' },
        ],
    },
    {
        version: '1.12.0',
        month: '2026-09',
        notes: [
            { key: 'smogon-tiers', title: 'patchNotes.tiersTitle' },
            { key: 'builder-tier-filter', title: 'patchNotes.tierFilterTitle' },
        ],
    },
    {
        version: '1.11.0',
        month: '2026-09',
        notes: [{ key: 'puzzle-forum-share', title: 'patchNotes.puzzleShareTitle' }],
    },
    {
        version: '1.10.0',
        month: '2026-09',
        notes: [
            { key: 'forum-battle-invites', title: 'patchNotes.invitesTitle' },
            { key: 'feed-latest-message', title: 'patchNotes.latestTitle' },
        ],
    },
    {
        version: '1.9.0',
        month: '2026-09',
        notes: [
            { key: 'tera-toggle', title: 'patchNotes.teraTitle' },
            { key: 'patch-history', title: 'patchNotes.historyTitle' },
        ],
    },
    {
        version: '1.8.0',
        month: '2026-09',
        notes: [
            { key: 'champions-dex', title: 'patchNotes.championsTitle' },
            { key: 'playthrough-mode', title: 'patchNotes.playthroughTitle' },
            { key: 'new-games', title: 'patchNotes.newGamesTitle' },
        ],
    },
    {
        version: '1.7.3',
        month: '2026-06',
        notes: [{ key: 'cores-suggestions', title: 'patchNotes.synergyTitle' }],
    },
    {
        version: '1.7.2',
        month: '2026-06',
        notes: [{ key: 'pokepuzzle', title: 'patchNotes.pokepuzzleTitle' }],
    },
    {
        version: '1.7.0',
        month: '2026-06',
        notes: [{ key: 'chat-feed', title: 'patchNotes.feedTitle' }],
    },
    {
        version: '1.6.0',
        month: '2026-06',
        notes: [
            { key: 'active-team', title: 'patchNotes.activeTeamTitle' },
            { key: 'locations', title: 'patchNotes.locationsTitle' },
        ],
    },
];

export const CURRENT_RELEASE = RELEASES[0];
export const PAST_RELEASES = RELEASES.slice(1);

/**
 * '2026-09' → "September 2026" / "Setembro de 2026". Formatted rather than
 * translated so shipping a release never means writing a date string twice.
 */
export function formatReleaseMonth(month, language = 'en') {
    const [year, m] = String(month || '').split('-').map(Number);
    if (!year || !m) return '';
    const locale = language === 'pt' ? 'pt-BR' : 'en-US';
    const label = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' })
        .format(new Date(Date.UTC(year, m - 1, 1)));
    return label.charAt(0).toUpperCase() + label.slice(1);
}
