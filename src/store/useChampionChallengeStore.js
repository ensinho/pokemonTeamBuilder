import { create } from 'zustand';
import { track } from '../services/analytics';

import { challengeApi } from '../services/challengeApi';
import { DEFAULT_CHAMPION, isChampion } from '../utils/challengeChampions';
import { promptSignIn } from '../utils/navigation';
import { t } from '../utils/translate';
import { toast } from './useToastStore';
import { markGameDone } from '../hooks/useGamesToday';
import { paceFields } from '../utils/battlePace';

// This run's tap → answer times (utils/battlePace.js), sent with challenge_finish.
let runWaits = [];
const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const mark = (name) => { try { performance.mark(name); } catch { /* no User Timing */ } };
const measure = (name, from) => { try { performance.measure(name, from); } catch { /* no User Timing */ } };

/** An official run's stored status once it is over (an expired one is a loss). */
const FINISHED = new Set(['won', 'lost', 'expired']);

/**
 * The Champion Challenge screen's state. The server is the authority on every
 * fact here; this store only mirrors what `api/challenge.js` last said, plus
 * one optimistic field (`pending`).
 *
 * ## The turn, from the player's side
 *
 * A tap sets `pending` in the same frame — the screen swaps the buttons for
 * "Cynthia is thinking…" before the request leaves (the 2026-07-27 lesson: a
 * tap that shows nothing for half a second reads as a tap that failed). The
 * answer appends its lines and clears `pending`. A `staleTurn` (another tab
 * moved first) or a closed day is not an error to show: the store reloads the
 * real state and the screen redraws from it.
 *
 * Writes after an `await` go through `set((s) => …)`, never a copy of the state
 * taken before it (ux skill, smell 4).
 */

const KNOWN_ERRORS = new Set([
    'invalidTeam', 'invalidChoice', 'staleTurn', 'dayClosed', 'practiceLocked', 'signInRequired',
    'officialAlreadyPlayed', 'runEnded', 'notYourTurn', 'runNotFound', 'notOwner', 'offline', 'signedOut',
]);

export const challengeErrorText = (code) => t(`challenge.errors.${KNOWN_ERRORS.has(code) ? code : 'server'}`);

/** Errors that mean "what you see is out of date" — answered by reloading. */
const RELOAD_ERRORS = new Set(['staleTurn', 'dayClosed', 'runEnded', 'notYourTurn', 'officialAlreadyPlayed', 'practiceLocked']);

/** The board a run counts on: its team decides (ranking.js `boardOf`). */
const boardOfRun = (run) => (run?.teamSource === 'saved' ? 'free' : 'daily');

/** A run's game type (F4): runs from before doubles carry none — singles. */
const gameTypeOfRun = (run) => (run?.gameType === 'doubles' ? 'doubles' : 'singles');
const GAME_TYPES = new Set(['singles', 'doubles']);

const safely = async (request) => {
    try {
        return await request();
    } catch (_) {
        return { ok: false, status: 0, payload: {}, error: 'offline' };
    }
};

/** The champion picked last on this device: the screen opens on them. */
const CHAMPION_KEY = 'ptb:challenge:champion';
const savedChampion = () => {
    try {
        const id = localStorage.getItem(CHAMPION_KEY);
        return isChampion(id) ? id : DEFAULT_CHAMPION;
    } catch (_) {
        return DEFAULT_CHAMPION;
    }
};

/**
 * The game type picked last against each champion (F4, the plan's C4: "o
 * formato lembrado é por campeão, numa chave de treinador" — not a device key,
 * so it leaves with the session).
 */
const GAME_TYPE_KEY = 'ptb:challenge:gameType';
const savedGameTypes = () => {
    try {
        const parsed = JSON.parse(localStorage.getItem(GAME_TYPE_KEY) || '{}');
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
        return {};
    }
};
const savedGameType = (championId) => (savedGameTypes()[championId] === 'doubles' ? 'doubles' : 'singles');
const saveGameType = (championId, gameType) => {
    try {
        localStorage.setItem(GAME_TYPE_KEY, JSON.stringify({ ...savedGameTypes(), [championId]: gameType }));
    } catch (_) { /* private mode: this visit only */ }
};

/** The official the screen leads with among a game type's two: one in progress, else the Time do dia's, else the other. */
const leadOfficial = (officials) => {
    if (!officials) return null;
    const both = [officials.daily, officials.free].filter(Boolean);
    return both.find((o) => o.status === 'active') || officials.daily || officials.free || null;
};

/** Everything that belongs to one champion's day — cleared when the player picks another. */
const CHAMPION_STATE = {
    day: null,
    official: null,
    /** One official per board (server `officials`): `{daily, free}`, each `{runId, status, result}` or null — of the game type on screen. */
    officials: null,
    /** Both game types' officials (server `officialsByGameType`, F4): `{singles: {daily, free}, doubles: {daily, free}}`. */
    officialsByGameType: null,
    stats: null,
    /** The day's ranking (server `publicRanks`): top of both boards, counts, your place. */
    ranks: null,
    run: null,
    events: [],
    // Line count before the action that produced `events`: an event's `at` is relative to it.
    eventsBase: 0,
    pending: null,
    teamErrors: null,
};

const INITIAL = {
    status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
    // `run: null` means "no run" only once the first answer arrived (the
    // 2026-09-21 lesson: an empty value before the first reply is "not asked yet").
    hasLoaded: false,
    loadError: null,
    dayKey: null,
    nextResetAt: null,
    ...CHAMPION_STATE,
    /** Who the screen is about. */
    championId: DEFAULT_CHAMPION,
    /** Singles or doubles against them (F4): the picker's switch, remembered per champion. */
    gameType: 'singles',
    /** Today, per champion: `[{id, name, played, won}]` — the selector and the "next champion" card. */
    champions: null,
    /**
     * Every champion's ranking (server `ranksByChampion`): the ranking panel
     * shows either one without leaving the room. Kept when the room changes
     * champion (the next answer replaces it), so the panel never goes blank.
     */
    ranksByChampion: null,
    isStarting: false,
    isForfeiting: false,
};

/**
 * The rankings with one champion's replaced (a finish, or an older server's
 * answer). A champion's doubles ride beside their singles (F4): replacing one
 * keeps the other.
 */
const withChampionRanks = (all, championId, ranks, gameType = 'singles') => {
    if (!ranks) return all || null;
    const previous = all?.[championId] || null;
    if (gameType === 'doubles') {
        return { ...(all || {}), [championId]: { ...(previous || { boards: {}, mine: {}, week: null }), doubles: ranks } };
    }
    return { ...(all || {}), [championId]: { ...ranks, ...(previous?.doubles ? { doubles: previous.doubles } : {}) } };
};

/** Both game types' officials with one board's replaced (a finish on screen). */
const withOfficial = (byGameType, gameType, board, official) => ({
    ...(byGameType || {}),
    [gameType]: { daily: null, free: null, ...(byGameType?.[gameType] || {}), [board]: official },
});

/**
 * Stats after an official finish, from the answer's `stats` (`choose`,
 * `forfeit`). A server from before there were two officials a day sends only
 * the result's streak: then the day is counted here, as it always was.
 */
const statsFrom = (payload, previous) => {
    if (payload?.stats) return { ...previous, ...payload.stats };
    const won = payload?.status === 'won';
    return {
        ...previous,
        played: (previous?.played || 0) + 1,
        wins: (previous?.wins || 0) + (won ? 1 : 0),
        streak: payload?.result?.streak ?? 0,
        bestStreak: payload?.result?.bestStreak ?? previous?.bestStreak ?? 0,
    };
};

/** Today's summary of one champion after an official finishes on screen. */
const withChampionResult = (champions, championId, status) => champions?.map((c) => (c.id === championId
    ? { ...c, played: true, won: c.won || status === 'won' }
    : c));

export const useChampionChallengeStore = create((set, get) => ({
    ...INITIAL,
    championId: savedChampion(),
    gameType: savedGameType(savedChampion()),

    load: async () => {
        if (!get().hasLoaded) set({ status: 'loading' });
        const { championId, gameType: asked } = get();
        const res = await safely(() => challengeApi.state({ championId, gameType: asked }));
        // The player picked another champion while this one was loading.
        if (get().championId !== championId) return false;
        if (!res.ok) {
            // Data already on screen stays; only a first load becomes an error screen.
            set((s) => ({ status: s.hasLoaded ? 'ready' : 'error', loadError: res.error }));
            if (get().hasLoaded) toast.error(challengeErrorText(res.error));
            return false;
        }
        const {
            dayKey, nextResetAt, day, official, officials = null, run, stats, ranks = null, champions = null, ranksByChampion = null,
            officialsByGameType = null,
        } = res.payload;
        // A battle in progress in the other game type comes first: the server says which it showed.
        const gameType = GAME_TYPES.has(res.payload.gameType) ? res.payload.gameType : asked;
        const allOfficials = officialsByGameType || (officials ? { singles: officials } : null);
        // An official battle already finished today (on this device or another): the day's loop knows.
        const everyOfficial = Object.values(allOfficials || {}).flatMap((byBoard) => Object.values(byBoard || {}));
        if (everyOfficial.some((o) => o && FINISHED.has(o.status))) markGameDone('challenge');
        set((s) => ({
            status: 'ready', hasLoaded: true, loadError: null, dayKey, nextResetAt, day, official, officials, stats, run, ranks, champions, pending: null,
            gameType,
            officialsByGameType: allOfficials,
            // A server from before sends only this champion's.
            ranksByChampion: ranksByChampion || withChampionRanks(s.ranksByChampion, championId, ranks),
        }));
        return true;
    },

    /**
     * Singles or doubles (F4): the picker's switch. Nothing to fetch — the day
     * carries both Times do dia and the state both game types' officials — so
     * it answers in the same frame. Kept per champion for the next visit.
     */
    selectGameType: (gameType) => {
        if (!GAME_TYPES.has(gameType) || get().pending || get().isStarting) return false;
        if (gameType === get().gameType) return true;
        saveGameType(get().championId, gameType);
        set((s) => {
            const officials = s.officialsByGameType?.[gameType] || { daily: null, free: null };
            return { gameType, officials, official: leadOfficial(officials), teamErrors: null };
        });
        return true;
    },

    /**
     * Face another champion: their team, ranking and record. What the screen
     * knew of the previous one goes at once; resolves with whether their day
     * arrived (true at once for the champion already on screen).
     */
    selectChampion: async (championId) => {
        if (!isChampion(championId) || get().pending || get().isStarting) return false;
        if (championId === get().championId) return true;
        try { localStorage.setItem(CHAMPION_KEY, championId); } catch (_) { /* private mode: this visit only */ }
        set({ ...CHAMPION_STATE, championId, gameType: savedGameType(championId) });
        return get().load();
    },

    /**
     * Open the official run or a practice rematch.
     * @param {{practice?: boolean, team: {source: 'daily'} | {source: 'saved', teamId, name, showdownText}, trainerName?: string}} input
     */
    start: async ({ practice = false, team, trainerName, rematch = false, gameType: asked = null }) => {
        if (get().isStarting) return false;
        set({ isStarting: true, teamErrors: null });
        try {
            // A rematch replays the game type of the battle it follows.
            const gameType = asked === 'doubles' || asked === 'singles' ? asked : get().gameType;
            const res = await safely(() => challengeApi.start({ championId: get().championId, gameType, practice, team, trainerName }));
            if (!res.ok) {
                if (res.error === 'invalidTeam') {
                    set({ teamErrors: res.payload?.errors || [] });
                } else if (res.error === 'signInRequired') {
                    promptSignIn('signIn');
                } else if (RELOAD_ERRORS.has(res.error)) {
                    await get().load();
                } else {
                    toast.error(challengeErrorText(res.error));
                }
                return false;
            }
            const p = res.payload;
            runWaits = [];
            track('challenge_start', {
                champion: get().championId, board: boardOfRun({ teamSource: team.source }), practice: Boolean(practice), rematch: Boolean(rematch),
                game_type: gameType,
            });
            set({
                run: {
                    runId: p.runId,
                    gameType: p.gameType === 'doubles' ? 'doubles' : 'singles',
                    practice: Boolean(p.practice),
                    status: p.status,
                    turn: p.turn,
                    teamSource: team.source,
                    teamName: team.name || null,
                    result: null,
                    winChanceCurve: null,
                    lines: p.lines || [],
                    // The easy days' KO hints for this turn, by move id (or none).
                    hints: p.hints || null,
                },
                events: p.events || [],
                eventsBase: 0,
                pending: null,
            });
            return true;
        } finally {
            set({ isStarting: false });
        }
    },

    /** One player choice (`move 2`, `switch 4`). `label` is what "you chose" shows. */
    choose: async (choice, label) => {
        const { run, pending } = get();
        if (!run || run.status !== 'active' || pending) return false;
        set({ pending: { choice, label, turn: run.turn } });
        const tapAt = nowMs();
        mark('challenge:tap');

        const res = await safely(() => challengeApi.choose({ runId: run.runId, turn: run.turn, choice }));
        if (res.ok) {
            runWaits.push(Math.round(nowMs() - tapAt));
            measure('challenge:wait', 'challenge:tap');
        }
        if (!res.ok) {
            set({ pending: null });
            if (RELOAD_ERRORS.has(res.error)) {
                await get().load();
                if (res.error === 'dayClosed') toast.info(challengeErrorText('dayClosed'));
            } else if (res.error === 'invalidChoice') {
                toast.error(challengeErrorText('invalidChoice'), { description: res.payload?.simError });
            } else {
                toast.error(challengeErrorText(res.error), {
                    actions: [{ label: t('challenge.battle.retry'), onClick: () => get().choose(choice, label) }],
                });
            }
            return false;
        }

        const p = res.payload;
        set((s) => {
            if (!s.run || s.run.runId !== run.runId) return { pending: null };
            const ended = p.status !== 'active';
            const next = {
                pending: null,
                events: p.events || [],
                eventsBase: s.run.lines.length,
                run: {
                    ...s.run,
                    turn: p.turn,
                    status: p.status,
                    lines: [...s.run.lines, ...(p.lines || [])],
                    hints: p.hints || null,
                    result: p.result || s.run.result,
                    winChanceCurve: p.result?.winChanceCurve ?? s.run.winChanceCurve,
                    winChanceMarks: p.result?.winChanceMarks ?? s.run.winChanceMarks,
                },
            };
            const gameType = gameTypeOfRun(s.run);
            if (p.ranks) {
                next.ranks = p.ranks;
                next.ranksByChampion = withChampionRanks(s.ranksByChampion, s.championId, p.ranks, gameType);
            }
            if (ended) {
                track('challenge_finish', {
                    champion: s.championId,
                    board: boardOfRun(s.run),
                    game_type: gameType,
                    result: p.status,
                    practice: Boolean(s.run.practice),
                    turns: p.result?.turns ?? null,
                    seals: p.result?.seals?.length || 0,
                    ...paceFields(runWaits),
                });
            }
            // The Rival chapter's marks (2026-11-06): a podium, a friend passed.
            // Imported on demand: this store must not pull Firebase Auth in
            // with it (its test runs with no Firebase config).
            if (ended && !s.run.practice && p.status === 'won') {
                const marks = [];
                if (p.result?.place && p.result.place <= 3) marks.push('podium');
                const league = p.ranks?.friends?.[boardOfRun(s.run)] || [];
                const me = league.find((row) => row.me);
                if (me && league.some((row) => !row.me && row.place > me.place)) marks.push('beatFriend');
                if (marks.length) import('./useAuthStore').then((m) => marks.forEach((mark) => m.markJourney(mark))).catch(() => {});
                // A seal was counted on the public profile: the trainer card reads it again.
                if (p.result?.seals?.length) {
                    Promise.all([import('./useAuthStore'), import('./useTrainerCosmeticsStore')])
                        .then(([auth, cosmetics]) => cosmetics.useTrainerCosmeticsStore.getState().forget(auth.useAuthStore.getState().userId))
                        .catch(() => {});
                }
            }
            if (ended && !s.run.practice) {
                markGameDone('challenge');
                const official = { runId: s.run.runId, status: p.status, result: p.result };
                next.official = official;
                next.officialsByGameType = withOfficial(s.officialsByGameType, gameType, boardOfRun(s.run), official);
                // The officials on screen are the run's game type's (the picker may show the other).
                if (gameType === s.gameType) next.officials = next.officialsByGameType[gameType];
                next.stats = statsFrom(p, s.stats);
                next.champions = withChampionResult(s.champions, s.championId, p.status);
            }
            return next;
        });
        return true;
    },

    forfeit: async () => {
        const { run } = get();
        if (!run || run.status !== 'active') return false;
        set({ isForfeiting: true });
        try {
            const res = await safely(() => challengeApi.forfeit({ runId: run.runId }));
            if (!res.ok) {
                if (RELOAD_ERRORS.has(res.error)) await get().load();
                else toast.error(challengeErrorText(res.error));
                return false;
            }
            const { result, ranks } = res.payload;
            const gameType = gameTypeOfRun(run);
            const lost = { runId: run.runId, status: 'lost', result };
            const byGameType = (s) => withOfficial(s.officialsByGameType, gameType, boardOfRun(run), lost);
            if (!run.practice) markGameDone('challenge');
            set((s) => ({
                ...(ranks ? { ranks, ranksByChampion: withChampionRanks(s.ranksByChampion, s.championId, ranks, gameType) } : {}),
                run: s.run?.runId === run.runId
                    ? { ...s.run, status: 'lost', result, winChanceCurve: result?.winChanceCurve ?? null, winChanceMarks: result?.winChanceMarks ?? null }
                    : s.run,
                ...(run.practice ? {} : {
                    official: lost,
                    officialsByGameType: byGameType(s),
                    officials: gameType === s.gameType ? byGameType(s)[gameType] : s.officials,
                    stats: statsFrom({ status: 'lost', ...res.payload }, s.stats),
                    champions: withChampionResult(s.champions, s.championId, 'lost'),
                }),
            }));
            return true;
        } finally {
            set({ isForfeiting: false });
        }
    },

    clearTeamErrors: () => set({ teamErrors: null }),

    /** A different account: nothing of the previous one may remain on screen (the champion picked stays). */
    reset: () => set((s) => ({ ...INITIAL, championId: s.championId, gameType: s.gameType })),
}));
