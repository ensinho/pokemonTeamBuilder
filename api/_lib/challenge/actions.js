import { AI_VERSION, decide } from '../ai/index.js';
import { DOUBLES_AI_VERSION } from '../ai/doubles/index.js';
import { FEATURE_VERSION } from '../ai/features.js';
import { championHpShare } from '../ai/doubles/features.js';
import { trainingRow, winProbDoublesFull, winProbFull } from '../ai/observe.js';
import DOUBLES_WIN_MODEL from '../ai/models/winprob-doubles-v1.js';
import WIN_MODEL from '../ai/models/winprob-v1.js';
import {
    CHAMPION_IDS, CHAMPIONS, CHOICE_PATTERN, DEFAULT_CHAMPION, DOUBLES_CHOICE_PATTERN, ENGINE_VERSION, GAME_TYPES,
    MAX_NAME_LENGTH, formatFor, gameTypeOf,
} from './constants.js';
import { dailyTeamFor } from './dailyTeam.js';
import { dayKeyAt, isoWeekOf, nextResetAt } from './day.js';
import { dialogueEvents } from './dialogue.js';
import { apply, battleNames, createMatch, outcome, owes, replay, requestOf, snapshot } from './engine.js';
import { fail } from './errors.js';
import { HINT_PROFILES, koHints } from './koHints.js';
import { nextSealCounts, sealsOf } from './seals.js';
import {
    effectiveStreak, nextStats, resultOf, statsOf, withStats,
} from './outcome.js';
import { boardOf, forgetPlayer, nextRanks, nextWeekRanks, passedFriends, placeOf, publicRanks, publicWeekRanks } from './ranking.js';
import { publicMega } from './megaPool.js';
import { aceFor, championTeamTextFor, dayMegaFor, difficultyFor } from './rotation.js';
import {
    buildDayDoc, officialRunId, paths, practiceRunId,
} from './runs.js';
import { validateTeam } from './validateTeam.js';

/**
 * The challenge's actions, independent of HTTP so they can be tested
 * against an in-memory Firestore. `api/challenge.js` is only the door.
 *
 * ## A turn (`choose`)
 *
 *   read run + secret → check owner, status, day, turn
 *   replay(seed, teams, choices)                       ~5–70 ms
 *   snapshot ← BEFORE the player's choice              (AI invariant I1)
 *   AI decides on the snapshot; player's choice applied (the sim validates it)
 *   while only Cynthia owes a choice (a faint): AI decides again
 *   transaction: re-read the turn, write round + choices + run (+ stats)
 *
 * The replay and the AI run **outside** the transaction: inside it there is
 * only a re-read of `turn` and the writes, so the document is locked for a
 * couple of round trips rather than for the whole computation. Two tabs racing
 * the same turn both compute; the second finds the turn moved and gets
 * `staleTurn`, and nothing it computed is written.
 */

const TRAINING_RETENTION_DAYS = 365;
const MAX_AI_TRACE = 10;
const MAX_FORCED_STEPS = 6;

const requireRegistered = (caller) => {
    if (caller.isAnonymous) throw fail(403, 'signInRequired');
};

const cleanName = (value) => String(value || '').replace(/[|\n\r]/g, '').trim().slice(0, MAX_NAME_LENGTH);

const makeSeed = (randomInt) => [0, 1, 2, 3].map(() => randomInt(0x10000));

/** The champion a request names; none means Cynthia, as before there were two. */
const championFrom = (value) => {
    if (value === undefined || value === null || value === '') return DEFAULT_CHAMPION;
    if (!CHAMPION_IDS.includes(value)) throw fail(400, 'badRequest', { detail: 'championId' });
    return value;
};

/** A run's champion: runs from before there were two carry none. */
const championOfRun = (run) => (CHAMPIONS[run?.championId] ? run.championId : DEFAULT_CHAMPION);

/** A run's game type (F4): runs from before doubles carry none — singles. */
const gameTypeOfRun = (run) => gameTypeOf(run?.gameType);

/**
 * Every official a trainer can have against one champion on one day: a board
 * (Time do dia, own team) per game type — `[{board, gameType}]`, singles first.
 */
const OFFICIAL_KEYS = GAME_TYPES.flatMap((gameType) => ['daily', 'free'].map((board) => ({ board, gameType })));

/** The record the screen shows for one champion. */
const statsView = (stats, dayKey) => ({
    streak: effectiveStreak(stats, dayKey),
    bestStreak: stats.bestStreak || 0,
    wins: stats.wins || 0,
    played: stats.played || 0,
});

/** The player's team for `start`: the champion's Time do dia (of the game type), or a validated saved team. */
const resolveTeam = (team, dayKey, championId, gameType = 'singles') => {
    if (team?.source === 'daily') {
        return { text: dailyTeamFor(dayKey, championId, gameType).showdownText, source: 'daily', name: 'daily', tier: 'daily' };
    }
    if (team?.source !== 'saved') throw fail(400, 'badRequest', { detail: 'team.source must be "saved" or "daily"' });
    const checked = validateTeam(team.showdownText);
    if (!checked.ok) throw fail(400, 'invalidTeam', { errors: checked.errors });
    return {
        text: checked.text,
        source: 'saved',
        name: cleanName(team.name) || 'team',
        // A label only — computed by the client, recorded, never trusted.
        tier: String(team.tier || '').slice(0, 12),
    };
};

/**
 * The win-chance curve's first point (the player's chance, full information)
 * and its mark — the battle turn and the player's log length at that moment.
 */
/**
 * The player's win chance now, for the curve: the M1 model in singles; in
 * doubles the doubles win model (F5), which reads both positions — M1 reads one
 * Pokémon a side and would describe a battle that isn't being played. Until F5
 * the doubles curve was the player's share of the HP left on both teams; it
 * stays as the fallback, so a point the model can't take never costs a move.
 */
const winPoint = (battle, gameType, models) => {
    if (gameType !== 'doubles') return winProbFull(snapshot(battle), models.singles);
    try {
        const p = winProbDoublesFull(snapshot(battle), models.doubles);
        if (p !== null) return p;
    } catch {
        // The fallback below.
    }
    const share = championHpShare(battle);
    return share === null ? null : Math.round(1000 * (1 - share)) / 1000;
};

const firstCurvePoint = (battle, lineCount, models, gameType = 'singles') => {
    const p = winPoint(battle, gameType, models);
    return p === null
        ? { winCurve: [], winMarks: [] }
        : { winCurve: [p], winMarks: [{ turn: battle.turn, line: lineCount }] };
};

/** The curve as a run and a result carry it: both arrays, or neither. */
const curveFields = (curve = [], marks = []) => (curve?.length
    ? { winChanceCurve: curve, winChanceMarks: marks?.length === curve.length ? marks : null }
    : { winChanceCurve: null, winChanceMarks: null });

/**
 * @param {{db: object, appId: string, now?: () => number, randomInt: (n: number) => number,
 *          model?: object|null, doublesModel?: object|null}} deps
 *        `model` is M1 (singles' curve and the AI's lookahead), `doublesModel` the doubles curve's.
 */
export const createChallengeService = ({ db, appId, now = () => Date.now(), randomInt, model = WIN_MODEL, doublesModel = DOUBLES_WIN_MODEL }) => {
    const p = paths(appId);
    const models = { singles: model, doubles: doublesModel };

    // Sua liga (2026-11-06): the caller's friends, read once per request.
    // Best-effort — a failure only means no friends board this time.
    const friendUidsOf = async (uid) => {
        try {
            const snap = await db.collection(`artifacts/${appId}/friendships`).where('members', 'array-contains', uid).get();
            return snap.docs.map((d) => (d.data().members || []).find((m) => m !== uid)).filter(Boolean);
        } catch {
            return [];
        }
    };

    // "Ana passou você" into each passed friend's Pokégear (api/_lib/socialNotify.js shape).
    const tellPassed = async ({ uids, caller, championId, name, profile }) => {
        if (!uids.length) return;
        const stamp = new Date(now()).toISOString();
        await Promise.all(uids.map((uid) => db.doc(`artifacts/${appId}/users/${uid}/inbox/passed_${championId}_${caller.uid}`).set({
            kind: 'passed',
            champion: championId,
            fromUid: caller.uid,
            fromName: String(name || 'Trainer').slice(0, 40),
            fromAvatar: Number.isInteger(profile?.avatarPokemonId) ? profile.avatarPokemonId : null,
            fromSprite: typeof profile?.trainerSprite === 'string' ? profile.trainerSprite : null,
            createdAt: stamp,
            read: false,
        }).catch(() => {})));
    };
    const ref = (path) => db.doc(path);

    const expire = async (run, runId, dayKey) => {
        await db.runTransaction(async (tx) => {
            const fresh = await tx.get(ref(p.run(runId)));
            const statsSnap = run.practice ? null : await tx.get(ref(p.stats(run.uid)));
            if (fresh.data()?.status !== 'active') return;
            const stamp = new Date(now()).toISOString();
            tx.update(ref(p.run(runId)), { status: 'expired', updatedAt: stamp, endedAt: stamp });
            if (!run.practice) {
                const championId = championOfRun(run);
                const next = nextStats(statsOf(statsSnap.data(), championId, run.uid), { dayKey: run.dayKey, status: 'expired' });
                tx.set(ref(p.stats(run.uid)), withStats(statsSnap.data(), championId, next, run.uid));
            }
        });
        throw fail(410, 'dayClosed', { status: 'expired', dayKey });
    };

    /** A run the caller owns, still playable today. */
    const loadOwnRun = async (uid, runId) => {
        if (typeof runId !== 'string' || !runId || runId.length > 160 || runId.includes('/')) throw fail(400, 'badRequest', { detail: 'runId' });
        const [runSnap, secretSnap] = await Promise.all([ref(p.run(runId)).get(), ref(p.secret(runId)).get()]);
        if (!runSnap.exists) throw fail(404, 'runNotFound');
        const run = runSnap.data();
        if (run.uid !== uid) throw fail(403, 'notOwner');
        if (run.status !== 'active') throw fail(409, 'runEnded', { status: run.status });
        const today = dayKeyAt(now());
        if (run.dayKey !== today) await expire(run, runId, today);
        return { run, secret: secretSnap.data() };
    };

    const ensureDay = async (caller, body = {}) => {
        const championId = championFrom(body?.championId);
        const dayKey = dayKeyAt(now());
        const created = await db.runTransaction(async (tx) => {
            const snap = await tx.get(ref(p.day(dayKey, championId)));
            if (snap.exists) return false;
            tx.set(ref(p.day(dayKey, championId)), buildDayDoc({ dayKey, championId, aiVersion: AI_VERSION, nowMs: now() }));
            return true;
        });
        return { dayKey, created };
    };

    /**
     * Whether the caller finished and beat each champion today — the selector
     * and the "another champion is waiting" card. `known` spares the reads of
     * the champion already loaded. A champion with a Mega of the day (Steven)
     * also names it, so the room can show it before the walk: it is public.
     */
    const championsToday = async (uid, dayKey, known) => Promise.all(CHAMPION_IDS.map(async (id) => {
        const officials = known[id] || (uid
            ? await Promise.all(OFFICIAL_KEYS.map(async ({ board, gameType }) => {
                const snap = await ref(p.run(officialRunId(uid, dayKey, id, board, gameType))).get();
                return snap.exists ? snap.data() : null;
            }))
            : []);
        const mega = dayMegaFor(dayKey, id);
        return {
            id,
            name: CHAMPIONS[id].name,
            played: officials.some((run) => run && run.status !== 'active'),
            won: officials.some((run) => run?.status === 'won'),
            ...(mega ? { mega: publicMega(mega) } : {}),
        };
    }));

    /** A run as the player may see it: no seed, no choices, no AI trace. */
    const publicRun = (runId, run, lines, hints = null) => ({
        runId,
        gameType: gameTypeOfRun(run),
        practice: Boolean(run.practice),
        status: run.status,
        turn: run.turn,
        teamSource: run.teamSource,
        teamName: run.teamName,
        result: run.result || null,
        winChanceCurve: run.status === 'active' ? null : (run.winChanceCurve || null),
        winChanceMarks: run.status === 'active' ? null : (run.winChanceMarks || null),
        lines,
        // The easy days' KO hints for the turn on screen (koHints.js).
        ...(hints ? { hints } : {}),
    });

    /**
     * Everything the challenge screen needs, in one call: today's public day,
     * the run to show (an active practice, else the official one) with all of
     * the player's log lines, and their streak.
     *
     * The screen reads through here rather than straight from Firestore: it
     * needs the function warm anyway (its first `choose` would pay the cold
     * start), so this call is the warm-up, and it spares one read per round.
     * The Home card, which must never wake the function, reads Firestore.
     */
    const state = async (caller, body = {}) => {
        const championId = championFrom(body?.championId);
        // The game type the screen asked for (F4); a battle in progress in the other one wins below.
        const asked = gameTypeOf(body?.gameType);
        const nowMs = now();
        const dayKey = dayKeyAt(nowMs);
        let daySnap = await ref(p.day(dayKey, championId)).get();
        if (!daySnap.exists) {
            await ensureDay(caller, { championId });
            daySnap = await ref(p.day(dayKey, championId)).get();
        }
        const day = daySnap.data();
        const base = {
            dayKey,
            championId,
            nextResetAt: nextResetAt(nowMs),
            day: {
                difficulty: day.difficulty,
                challengeKey: day.challengeKey,
                championName: day.championName,
                lineup: day.lineup,
                dailyTeam: { members: day.dailyTeam?.members || [] },
                // The doubles Time do dia (F4). Days written before it carry none: drawn here, it is pure.
                doublesTeam: { members: day.doublesTeam?.members || dailyTeamFor(dayKey, championId, 'doubles').members },
                // The Mega of the day (Steven): public, named before the battle.
                ...(day.mega ? { mega: day.mega } : {}),
            },
        };
        // Every champion's ranking, so the screen can show either board without
        // leaving the room (and fall back to one that has players). `ranks`
        // stays the champion on screen's, for clients from before.
        const viewer = caller.isAnonymous ? null : caller.uid;
        const friendUids = viewer ? await friendUidsOf(viewer) : [];
        const ranksOf = async (id, gameType) => {
            const [snap, weekSnap] = await Promise.all([
                ref(p.ranks(dayKey, id, gameType)).get(), ref(p.week(isoWeekOf(dayKey), id, gameType)).get(),
            ]);
            const dayRanks = publicRanks(snap.exists ? snap.data() : null, viewer, 10, friendUids);
            const week = publicWeekRanks(weekSnap.exists ? weekSnap.data() : null, viewer, 10, friendUids);
            return dayRanks || week ? { ...(dayRanks || { boards: {}, mine: {} }), week } : null;
        };
        // A champion's singles boards stay where clients from before read them;
        // the doubles ones ride beside them (F4: the 2×2 ranking card).
        const allRanks = await Promise.all(CHAMPION_IDS.map(async (id) => {
            const [singles, doubles] = await Promise.all(GAME_TYPES.map((gameType) => ranksOf(id, gameType)));
            if (!singles && !doubles) return [id, null];
            return [id, { ...(singles || { boards: {}, mine: {}, week: null }), ...(doubles ? { doubles } : {}) }];
        }));
        base.ranksByChampion = Object.fromEntries(allRanks);
        base.ranks = base.ranksByChampion[championId];
        if (caller.isAnonymous) {
            return {
                ...base, gameType: asked, official: null, officials: null, officialsByGameType: null, run: null, stats: null,
                champions: await championsToday(null, dayKey, {}),
            };
        }

        // One official per board and game type: the first battle with the Time
        // do dia, and the first with your own team — in singles and in doubles.
        const ids = Object.fromEntries(OFFICIAL_KEYS.map(({ board, gameType }) => [
            `${gameType}:${board}`, officialRunId(caller.uid, dayKey, championId, board, gameType),
        ]));
        const [statsSnap, ...officialSnaps] = await Promise.all([
            ref(p.stats(caller.uid)).get(), ...OFFICIAL_KEYS.map(({ board, gameType }) => ref(p.run(ids[`${gameType}:${board}`])).get()),
        ]);
        const docs = Object.fromEntries(OFFICIAL_KEYS.map(({ board, gameType }, i) => [
            `${gameType}:${board}`, officialSnaps[i].exists ? officialSnaps[i].data() : null,
        ]));
        const stats = statsOf(statsSnap.exists ? statsSnap.data() : null, championId, caller.uid);

        // Each board shows its latest practice once its official is over; the
        // screen gets a battle in progress first (of either game type — one runs
        // at a time), else whichever of the asked game type moved last.
        const candidates = (await Promise.all(OFFICIAL_KEYS.map(async ({ board, gameType }) => {
            const key = `${gameType}:${board}`;
            const official = docs[key];
            if (!official) return null;
            if (official.status !== 'active' && official.activePracticeId) {
                const practiceSnap = await ref(p.run(official.activePracticeId)).get();
                if (practiceSnap.exists) return { board, gameType, runId: official.activePracticeId, run: practiceSnap.data() };
            }
            return { board, gameType, runId: ids[key], run: official };
        }))).filter(Boolean);
        const latest = (a, b) => String(b.run.updatedAt || '').localeCompare(String(a.run.updatedAt || ''));
        const shown = candidates.filter((c) => c.run.status === 'active').sort(latest)[0]
            || candidates.filter((c) => c.gameType === asked).sort(latest)[0]
            || null;
        const gameType = shown?.gameType || asked;

        let run = null;
        if (shown) {
            const secret = (await ref(p.secret(shown.runId)).get()).data();
            const match = replay({ format: secret.format, seed: secret.seed, teams: secret.teams, names: secret.names, choices: secret.choices });
            const hints = shown.run.status === 'active' && shown.gameType === 'singles'
                ? koHints(match.battle, match.lines.p1, secret.profileKey) : null;
            run = publicRun(shown.runId, shown.run, match.lines.p1, hints);
        }

        const summaryOf = (key) => (docs[key] ? { runId: ids[key], status: docs[key].status, result: docs[key].result || null } : null);
        const officialsByGameType = Object.fromEntries(GAME_TYPES.map((type) => [
            type, { daily: summaryOf(`${type}:daily`), free: summaryOf(`${type}:free`) },
        ]));
        const officials = officialsByGameType[gameType];
        return {
            ...base,
            gameType,
            // The official of the board on screen — what the screen read before there were two.
            official: shown ? officials[shown.board] : null,
            officials,
            officialsByGameType,
            run,
            stats: statsView(stats, dayKey),
            champions: await championsToday(caller.uid, dayKey, { [championId]: Object.values(docs) }),
        };
    };

    const start = async (caller, body) => {
        requireRegistered(caller);
        const championId = championFrom(body.championId);
        const champion = CHAMPIONS[championId];
        const practice = Boolean(body.practice);
        const dayKey = dayKeyAt(now());
        const gameType = gameTypeOf(body.gameType);
        const doubles = gameType === 'doubles';
        const team = resolveTeam(body.team, dayKey, championId, gameType);
        // The team decides the board, and each board (of each game type) has its own official run.
        const board = boardOf(team.source);
        const officialId = officialRunId(caller.uid, dayKey, championId, board, gameType);
        const otherIds = OFFICIAL_KEYS
            .filter((key) => key.board !== board || key.gameType !== gameType)
            .map((key) => officialRunId(caller.uid, dayKey, championId, key.board, key.gameType));

        return db.runTransaction(async (tx) => {
            const [daySnap, officialSnap, ...otherSnaps] = await Promise.all([
                tx.get(ref(p.day(dayKey, championId))), tx.get(ref(p.run(officialId))), ...otherIds.map((id) => tx.get(ref(p.run(id)))),
            ]);
            const official = officialSnap.exists ? officialSnap.data() : null;
            const others = otherSnaps.map((snap) => (snap.exists ? snap.data() : null));
            // One battle at a time against a champion: one in progress is resumed, not doubled.
            const busy = others.findIndex((other) => other?.status === 'active');
            if (busy >= 0) throw fail(409, 'officialAlreadyPlayed', { runId: otherIds[busy], status: 'active' });
            let runId = officialId;
            let practiceN = null;
            if (!practice) {
                if (official) throw fail(409, 'officialAlreadyPlayed', { runId: officialId, status: official.status });
            } else {
                if (!official || official.status === 'active') throw fail(403, 'practiceLocked');
                practiceN = (official.practiceCount || 0) + 1;
                runId = practiceRunId(officialId, practiceN);
            }
            // A new battle closes a practice still open on any board.
            const openPractices = [];
            for (const parent of [official, ...others]) {
                if (!parent?.activePracticeId) continue;
                const prev = await tx.get(ref(p.run(parent.activePracticeId)));
                if (prev.exists && prev.data().status === 'active') openPractices.push(parent.activePracticeId);
            }

            const seed = makeSeed(randomInt);
            const names = battleNames(body.trainerName, champion.name);
            const teams = { p1: team.text, p2: championTeamTextFor(dayKey, championId) };
            const format = formatFor(gameType);
            const match = createMatch({ seed, teams, names, format });
            const lines = match.lines.p1;
            const spoken = dialogueEvents([], lines, {
                said: [], aceSpecies: aceFor(dayKey, championId), championName: champion.name, championId,
            });
            const stamp = new Date(now()).toISOString();
            const difficulty = difficultyFor(dayKey);
            // The KO hints read one Pokémon a side: singles only.
            const hinted = !doubles && HINT_PROFILES.has(difficulty);

            if (!daySnap.exists) tx.set(ref(p.day(dayKey, championId)), buildDayDoc({ dayKey, championId, aiVersion: AI_VERSION, nowMs: now() }));
            tx.set(ref(p.run(runId)), {
                uid: caller.uid,
                dayKey,
                practice,
                practiceN,
                championId,
                gameType,
                challengeKey: difficulty,
                board,
                teamSource: team.source,
                teamName: team.name,
                teamTier: team.tier,
                // Played with the easy days' KO hints on (koHints.js): the replay and the ranking know.
                ...(hinted ? { hints: true } : {}),
                status: 'active',
                turn: 0,
                roundCount: 1,
                lineCount: lines.length,
                result: null,
                winChanceCurve: null,
                winChanceMarks: null,
                engineVersion: ENGINE_VERSION,
                aiVersion: doubles ? DOUBLES_AI_VERSION : AI_VERSION,
                createdAt: stamp,
                updatedAt: stamp,
                endedAt: null,
                ...(practice ? {} : { practiceCount: 0, activePracticeId: null }),
            });
            tx.set(ref(p.round(runId, 0)), { seq: 0, turn: 0, lines, events: spoken.events, createdAt: stamp });
            tx.set(ref(p.secret(runId)), {
                format,
                seed,
                teams,
                names,
                profileKey: difficulty,
                choices: [],
                aiTrace: [],
                said: spoken.said,
                ...firstCurvePoint(match.battle, lines.length, models, gameType),
                training: [],
            });
            if (practice) tx.update(ref(p.run(officialId)), { practiceCount: practiceN, activePracticeId: runId, updatedAt: stamp });
            for (const id of openPractices) tx.update(ref(p.run(id)), { status: 'lost', updatedAt: stamp, endedAt: stamp });
            const hints = hinted ? koHints(match.battle, lines, difficulty) : null;
            return { runId, gameType, turn: 0, status: 'active', practice, lines, events: spoken.events, ...(hints ? { hints } : {}) };
        });
    };

    const choose = async (caller, body) => {
        requireRegistered(caller);
        const choice = String(body.choice || '').trim();
        // Shape first, before any read; the run's own grammar once it is loaded.
        if (!CHOICE_PATTERN.test(choice) && !DOUBLES_CHOICE_PATTERN.test(choice)) throw fail(400, 'invalidChoice', { detail: 'format' });
        if (!Number.isInteger(body.turn)) throw fail(400, 'badRequest', { detail: 'turn' });

        const { run, secret } = await loadOwnRun(caller.uid, body.runId);
        const gameType = gameTypeOfRun(run);
        const doubles = gameType === 'doubles';
        if (!(doubles ? DOUBLES_CHOICE_PATTERN : CHOICE_PATTERN).test(choice)) throw fail(400, 'invalidChoice', { detail: 'format' });
        if (body.turn !== run.turn) throw fail(409, 'staleTurn', { turn: run.turn });
        const championId = championOfRun(run);
        const champion = CHAMPIONS[championId];
        // The day's ace: who the AI keeps for last, and who her "ace" line is about.
        const aceSpecies = aceFor(run.dayKey, championId);

        const match = replay({ format: secret.format, seed: secret.seed, teams: secret.teams, names: secret.names, choices: secret.choices });
        const { battle } = match;
        if (!owes(battle, 'p1')) throw fail(409, 'notYourTurn', { turn: run.turn });

        const decisions = [];
        const newChoices = [];
        let training = null;
        const decideNow = () => decide({
            snapshot: snapshot(battle),
            request: requestOf(battle, 'p2'),
            p2Lines: match.lines.p2,
            seed: secret.seed,
            turn: `${run.turn}.${decisions.length}`,
            profileKey: secret.profileKey,
            championId,
            aceSpecies,
            model,
        });

        // I1: Cynthia's choice for this turn comes from the battle *before* the player's.
        const aiFirst = owes(battle, 'p2') ? decideNow() : null;
        if (aiFirst) decisions.push(aiFirst);
        // The training rows describe one Pokémon a side: singles only.
        if (aiFirst && !doubles && !requestOf(battle, 'p1')?.forceSwitch) {
            training = trainingRow({ snapshot: snapshot(battle), p2Lines: match.lines.p2, p1Request: requestOf(battle, 'p1'), p1Choice: choice });
        }

        const mine = apply(match, 'p1', choice);
        if (!mine.ok) throw fail(400, 'invalidChoice', { simError: mine.error });
        newChoices.push({ side: 'p1', choice, turn: run.turn });

        const applyAi = (decision) => {
            let result = apply(match, 'p2', decision.choice);
            let used = decision.choice;
            if (!result.ok) {
                // Never expected (I6), never fatal: the sim's default is legal.
                used = 'default';
                result = apply(match, 'p2', used);
                decision.trace = { ...decision.trace, refused: decision.choice };
            }
            newChoices.push({ side: 'p2', choice: used, turn: run.turn });
        };
        if (aiFirst) applyAi(aiFirst);

        // After a faint the sim may ask only her; answer within the same request
        // so the player never waits on a turn that is the CPU's.
        for (let step = 0; step < MAX_FORCED_STEPS && owes(battle, 'p2') && !owes(battle, 'p1'); step += 1) {
            const next = decideNow();
            decisions.push(next);
            applyAi(next);
        }

        const out = outcome(battle);
        const status = out.ended ? (out.winner === 'p1' ? 'won' : 'lost') : 'active';
        const newLines = match.lines.p1.slice(run.lineCount);
        const winNow = winPoint(battle, gameType, models);
        const winCurve = winNow === null ? (secret.winCurve || []) : [...(secret.winCurve || []), winNow];
        // Where each point was taken: the battle turn and the player's log length,
        // so the result can name what caused the biggest swing.
        const winMarks = winNow === null ? (secret.winMarks || []) : [...(secret.winMarks || []), { turn: battle.turn, line: match.lines.p1.length }];
        const lastWin = secret.winCurve?.length ? secret.winCurve[secret.winCurve.length - 1] : null;
        const spoken = dialogueEvents(match.lines.p1.slice(0, run.lineCount), newLines, {
            said: secret.said || [],
            aceSpecies,
            championName: champion.name,
            championId,
            // Her view of the swing: 1 − the player's chance.
            winProb: { before: lastWin === null ? null : 1 - lastWin, after: winNow === null ? null : 1 - winNow },
        });
        const result = out.ended ? resultOf(out, status) : null;
        // What the win was like (seals.js): on the result, and counted on the profile below.
        const seals = sealsOf(match.lines.p1, { won: status === 'won', turns: out.turns, championMega: Boolean(dayMegaFor(run.dayKey, championId)) });
        if (result && seals.length) result.seals = seals;
        const stamp = new Date(now()).toISOString();
        const trainingRows = training ? [...(secret.training || []), training] : (secret.training || []);

        let prevRanksDoc = null;
        let winnerProfile = null;
        const { stats, ranks } = await db.runTransaction(async (tx) => {
            const fresh = await tx.get(ref(p.run(body.runId)));
            const statsSnap = out.ended && !run.practice ? await tx.get(ref(p.stats(caller.uid))) : null;
            const ranksSnap = statsSnap ? await tx.get(ref(p.ranks(run.dayKey, championId, gameType))) : null;
            // A win takes a place, and the row shows the trainer's public profile.
            const profileSnap = ranksSnap && status === 'won' ? await tx.get(ref(p.profile(caller.uid))) : null;
            const weekSnap = ranksSnap && status === 'won' ? await tx.get(ref(p.week(isoWeekOf(run.dayKey), championId, gameType))) : null;
            if (fresh.data()?.turn !== run.turn || fresh.data()?.status !== 'active') {
                throw fail(409, 'staleTurn', { turn: fresh.data()?.turn ?? run.turn });
            }

            tx.set(ref(p.round(body.runId, run.roundCount)), { seq: run.roundCount, turn: run.turn + 1, lines: newLines, events: spoken.events, createdAt: stamp });
            tx.set(ref(p.secret(body.runId)), {
                ...secret,
                choices: [...secret.choices, ...newChoices],
                aiTrace: [...(secret.aiTrace || []), ...decisions.map((d) => d.trace).filter(Boolean)].slice(-MAX_AI_TRACE),
                said: spoken.said,
                winCurve,
                winMarks,
                training: trainingRows,
            });
            tx.update(ref(p.run(body.runId)), {
                turn: run.turn + 1,
                roundCount: run.roundCount + 1,
                lineCount: match.lines.p1.length,
                status,
                result,
                updatedAt: stamp,
                ...(out.ended ? { endedAt: stamp, ...curveFields(winCurve, winMarks) } : {}),
            });

            let nextStatsDoc = null;
            if (statsSnap) {
                nextStatsDoc = nextStats(statsOf(statsSnap.data(), championId, caller.uid), { dayKey: run.dayKey, status });
                tx.set(ref(p.stats(caller.uid)), withStats(statsSnap.data(), championId, nextStatsDoc, caller.uid));
            }
            // The day's ranking: every official finish counts, a win takes a place.
            let nextRanksDoc = null;
            if (ranksSnap) {
                prevRanksDoc = ranksSnap.exists ? ranksSnap.data() : null;
                winnerProfile = profileSnap?.exists ? profileSnap.data() : null;
                nextRanksDoc = nextRanks(ranksSnap.exists ? ranksSnap.data() : null, {
                    dayKey: run.dayKey, teamSource: run.teamSource, uid: caller.uid, name: secret.names?.p1 || 'Trainer', status, result, at: stamp,
                    profile: profileSnap?.exists ? profileSnap.data() : null,
                });
                tx.set(ref(p.ranks(run.dayKey, championId, gameType)), nextRanksDoc);
            }
            // An official win's seals, on the trainer card. Server-only, like the
            // friend battles' record: firestore.rules keeps clients from touching it.
            if (profileSnap?.exists && seals.length) {
                tx.set(ref(p.profile(caller.uid)), { challengeSeals: nextSealCounts(profileSnap.data().challengeSeals, seals) }, { merge: true });
            }
            // The week's season: this day's best for this trainer, summed.
            if (weekSnap) {
                tx.set(ref(p.week(isoWeekOf(run.dayKey), championId, gameType)), nextWeekRanks(weekSnap.exists ? weekSnap.data() : null, {
                    weekKey: isoWeekOf(run.dayKey), dayKey: run.dayKey, uid: caller.uid, name: secret.names?.p1 || 'Trainer',
                    score: result?.score ?? 0, at: stamp, profile: profileSnap?.exists ? profileSnap.data() : null,
                }));
            }
            if (out.ended && trainingRows.length) {
                // Anonymous by construction: no uid, run id, names, team text or time of day.
                tx.set(db.collection(`artifacts/${appId}/aiTraining`).doc(), {
                    schema: 1,
                    aiVersion: AI_VERSION,
                    engineVersion: ENGINE_VERSION,
                    featureVersion: FEATURE_VERSION,
                    week: isoWeekOf(run.dayKey),
                    difficulty: secret.profileKey,
                    championId,
                    teamSource: run.teamSource,
                    outcome: status === 'won' ? 0 : 1,
                    turns: trainingRows,
                    expiresAt: new Date(now() + TRAINING_RETENTION_DAYS * 86_400_000).toISOString(),
                });
            }
            return { stats: nextStatsDoc, ranks: nextRanksDoc };
        });

        // Friends this win passed hear about it (after the commit, best-effort).
        // The Pokégear note names no game type yet: singles boards only.
        const friends = ranks && status === 'won' ? await friendUidsOf(caller.uid) : [];
        if (friends.length && !doubles) {
            const passed = passedFriends(prevRanksDoc, ranks, boardOf(run.teamSource), caller.uid, friends);
            await tellPassed({ uids: passed, caller, championId, name: secret.names?.p1, profile: winnerProfile });
        }

        const hints = status === 'active' && !doubles ? koHints(battle, match.lines.p1, secret.profileKey) : null;
        return {
            turn: run.turn + 1,
            status,
            lines: newLines,
            events: spoken.events,
            ...(hints ? { hints } : {}),
            result: result ? {
                ...result,
                streak: stats ? effectiveStreak(stats, run.dayKey) : null,
                bestStreak: stats?.bestStreak ?? null,
                ...curveFields(winCurve, winMarks),
                ...(ranks ? { board: boardOf(run.teamSource), place: placeOf(ranks, boardOf(run.teamSource), caller.uid) } : {}),
            } : null,
            ...(ranks ? { ranks: publicRanks(ranks, caller.uid, 10, friends) } : {}),
            ...(stats ? { stats: statsView(stats, run.dayKey) } : {}),
        };
    };

    const forfeit = async (caller, body) => {
        requireRegistered(caller);
        const { run, secret } = await loadOwnRun(caller.uid, body.runId);
        const championId = championOfRun(run);
        const gameType = gameTypeOfRun(run);
        const match = replay({ format: secret.format, seed: secret.seed, teams: secret.teams, names: secret.names, choices: secret.choices });
        const result = resultOf(outcome(match.battle), 'lost');
        const stamp = new Date(now()).toISOString();
        const { stats, ranks } = await db.runTransaction(async (tx) => {
            const fresh = await tx.get(ref(p.run(body.runId)));
            const statsSnap = run.practice ? null : await tx.get(ref(p.stats(caller.uid)));
            const ranksSnap = run.practice ? null : await tx.get(ref(p.ranks(run.dayKey, championId, gameType)));
            if (fresh.data()?.status !== 'active') throw fail(409, 'runEnded', { status: fresh.data()?.status });
            tx.update(ref(p.run(body.runId)), {
                status: 'lost', result, updatedAt: stamp, endedAt: stamp, forfeited: true, ...curveFields(secret.winCurve, secret.winMarks),
            });
            if (!statsSnap) return { stats: null, ranks: null };
            const next = nextStats(statsOf(statsSnap.data(), championId, caller.uid), { dayKey: run.dayKey, status: 'lost' });
            tx.set(ref(p.stats(caller.uid)), withStats(statsSnap.data(), championId, next, caller.uid));
            const nextRanksDoc = nextRanks(ranksSnap.exists ? ranksSnap.data() : null, {
                dayKey: run.dayKey, teamSource: run.teamSource, uid: caller.uid, name: secret.names?.p1 || 'Trainer', status: 'lost', result, at: stamp,
            });
            tx.set(ref(p.ranks(run.dayKey, championId, gameType)), nextRanksDoc);
            return { stats: next, ranks: nextRanksDoc };
        });
        return {
            status: 'lost',
            // A forfeit on the day's second board keeps a streak the first one won.
            result: {
                ...result,
                streak: stats ? effectiveStreak(stats, run.dayKey) : null,
                bestStreak: stats?.bestStreak ?? null,
                ...curveFields(secret.winCurve, secret.winMarks),
            },
            ...(ranks ? { ranks: publicRanks(ranks, caller.uid) } : {}),
            ...(stats ? { stats: statsView(stats, run.dayKey) } : {}),
        };
    };

    /**
     * Account deletion: take the caller off every day's ranking. The client
     * may not write the ranking (firestore.rules), so this is the one way out
     * of it. Runs and stats the client deletes itself (accountDeletion.js).
     */
    const forget = async (caller) => {
        if (!caller?.uid) throw fail(401, 'unauthenticated');
        const days = await db.collection(`artifacts/${appId}/public/data/challengeRanks`).where('players', 'array-contains', caller.uid).get();
        let removed = 0;
        for (const day of days.docs) {
            await db.runTransaction(async (tx) => {
                const fresh = await tx.get(day.ref);
                if (!fresh.exists) return;
                tx.set(day.ref, forgetPlayer(fresh.data(), caller.uid));
            });
            removed += 1;
        }
        return { removed };
    };

    /**
     * "Como venceu" (2026-11-06, social-heart C2): the win-chance curve of a
     * podium run — only for a trainer on today's top three of that board,
     * who has a public profile (the row already carries their uid). The
     * curve is a list of numbers: no team, no choices, no log.
     */
    const report = async (caller, body) => {
        const championId = CHAMPION_IDS.includes(body.championId) ? body.championId : CHAMPION_IDS[0];
        const board = body.board === 'free' ? 'free' : 'daily';
        const gameType = gameTypeOf(body.gameType);
        const uid = String(body.uid || '');
        const dayKey = String(body.dayKey || '');
        if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid) || !/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) throw fail(400, 'badRequest');
        const ranksSnap = await ref(p.ranks(dayKey, championId, gameType)).get();
        const top = (ranksSnap.exists ? ranksSnap.data().boards?.[board] || [] : []).slice(0, 3);
        const row = top.find((entry) => entry.uid === uid && entry.profile);
        if (!row) throw fail(404, 'notOnPodium');
        const run = await ref(p.run(officialRunId(uid, dayKey, championId, board, gameType))).get();
        const data = run.exists ? run.data() : {};
        return { curve: data.winChanceCurve || null, marks: data.winChanceMarks || null, turns: row.turns, remaining: row.remaining };
    };

    return { ensureDay, state, start, choose, forfeit, forget, report };
};
