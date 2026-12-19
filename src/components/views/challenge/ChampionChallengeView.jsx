import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    Clock, Crown, FastForward, Flame, GalleryHorizontal, Hammer, Music, Swords, Trophy, Volume2, VolumeX,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';

import { useChampionChallenge } from '../../../hooks/useChampionChallenge';
import { useConsoleInput } from '../../../hooks/useConsoleInput';
import { useConsoleLayout, useRailMode } from '../../../hooks/useConsoleLayout';
import { useDocumentMeta } from '../../../hooks/useDocumentMeta';
import { useFirestoreTeams } from '../../../hooks/useFirestoreTeams';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { useTranslation } from '../../../hooks/useTranslation';
import { useVersusSide } from '../../../hooks/useVersusSide';
import { useBattleSound } from '../../../hooks/useBattleSound';
import { useQuickLookMode } from '../../../hooks/useQuickLookMode';
import { useAuthStore } from '../../../store/useAuthStore';
import { useChampionChallengeStore } from '../../../store/useChampionChallengeStore';
import { toast } from '../../../store/useToastStore';
import { buildChallengeShare } from '../../../utils/challengeShare';
import { canChallengeInDoubles } from '../../../utils/battle';
import { counterTeamLink } from '../../../utils/challengeBoards';
import { useForumStore } from '../../../store/useForumStore';
import { track } from '../../../services/analytics';
import { championArt } from '../../../utils/challengeArt';
import { megaDisplayName } from '../../../hooks/useMegaStones';
import { CHAMPION_IDS, CHAMPION_NAMES, difficultyLabel as championDifficulty, isChampion } from '../../../utils/challengeChampions';
import { championRoster, railTeams, timeUntil } from '../../../utils/challengeView';
import { CHAMPION_ROOM } from '../../../utils/arenaMap';
import { CHAMPION_MOMENTS, finaleFor, hallDate, hallTeam, irisOrigin } from '../../../utils/championMoments';
import { holdMoments } from '../../../store/useMomentStore';
import { EmptyState } from '../../EmptyState';
import { ChallengeLoader } from './ChallengeLoader';
import { DsArena } from './ds/DsArena';
import { DsBattleReport } from './ds/DsBattleReport';
import { IslandChip } from '../../IslandChip';
import { DsBattleStage } from './ds/DsBattleStage';
import { DsConsole } from './ds/DsConsole';
import { DsChampionHint, DsResult, DsSignInGate } from './ds/DsPanels';
import { DsBlackout, DsHallOfFame, DsPowerOff, DsPowerOn } from './ds/DsMoments';
import { NextGameCard } from '../../NextGameCard';
import { nearMiss } from '../../../utils/nearMiss';
import { DsPoketch } from './ds/DsPoketch';
import { DsTeamPicker } from './ds/DsTeamPicker';
import { DsVersusLazy } from './ds/DsVersusLazy';
import { preloadVersus } from './ds/versusChunk';
import { ChallengeRanking, ChallengeRankingSheet } from './ChallengeRanking';
import { ChallengeTeamsRail } from './ChallengeTeamsRail';
import { ConsoleSoundControls } from './ConsoleSoundControls';
import '../../../styles/champion-challenge-ds.css';
import { ReminderOffer } from '../../ReminderOffer';
import { nudgeSupport, cancelSupportNudge } from '../../../services/supportNudge';
import { refreshChallengeRecord, useChallengeRecord } from '../../../services/challengeRecord';
import { challengeBadgesEarned } from '../../../constants/badges';
import { celebrateBadgeOnce } from '../../../hooks/useTrainerBadges';
import { useWeeklyRecap } from '../../../hooks/useWeeklyRecap';

// Last week's podium: its own chunk, fetched the first time it opens.
const WeeklyRecapDialog = lazy(() => import('./WeeklyRecapDialog'));
// The battle's comic strip, by the mascot (2026-11-17, "Fantasminha de plantão").
const BattleStripDialog = lazy(() => import('./BattleStripDialog'));

/**
 * `/challenge` — the daily battle against the Champion, in a DS console
 * (plan: docs/plans/daily-champion-challenge.md; system: docs/modules/daily_challenge.md).
 *
 *   arena ──walk to her──▶ dialogue ──▶ pick (or gate, for a guest)
 *     ──start──▶ transition (the VS card) ──▶ battle ──every moment played──▶ result
 *                                                 └── practice ──▶ pick
 *
 * Reloading mid-battle lands straight back in the battle. The screen reads
 * through the `state` action, which also warms the function while the player
 * walks.
 */
/** The boards a link may ask for (`?board=`), as the ranking names them. */
const LINK_BOARDS = ['daily', 'free'];

export function ChampionChallengeView() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const userId = useAuthStore((s) => s.userId);
    const isAnonymous = useAuthStore((s) => s.isAnonymous);
    const isAuthReady = useAuthStore((s) => s.isAuthReady);
    const trainerDisplayName = useAuthStore((s) => s.trainerDisplayName);
    const { savedTeams } = useFirestoreTeams();
    // Read before the battle ends, so the result can tell what it just earned.
    useChallengeRecord(userId, isAnonymous);
    const challenge = useChampionChallenge();
    const { load, reset, start, choose, forfeit, selectChampion, selectGameType } = challenge;
    const { championId, gameType } = challenge;
    // Champions in doubles (F4) open with the friend battles' doubles (utils/battle.js).
    const isAdmin = useAuthStore((s) => s.isAdmin);
    const specialBadge = useAuthStore((s) => s.specialBadge);
    const doublesOpen = canChallengeInDoubles({ isAdmin, specialBadge });
    useEffect(() => {
        if (!doublesOpen && gameType === 'doubles') selectGameType('singles');
    }, [doublesOpen, gameType, selectGameType]);
    // The Time do dia of the game type on screen: doubles has its own six.
    const dailyMembers = useMemo(() => (gameType === 'doubles'
        ? challenge.day?.doublesTeam?.members
        : challenge.day?.dailyTeam?.members) || [], [gameType, challenge.day]);
    const art = championArt(championId);
    const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
    // One screen on a desktop (Black & White's single-screen battle), two on a phone.
    const layout = useConsoleLayout();
    // Beside a desktop's one screen, where the column has room: the teams and the ranking.
    const [viewRef, railMode] = useRailMode(layout === 'single');
    const railsOn = railMode !== 'none';

    const [stage, setStage] = useState('arena');
    const [showRanks, setShowRanks] = useState(false);
    const [showStrip, setShowStrip] = useState(false);
    const [showRecap, setShowRecap] = useState(false);
    const [isSharing, setIsSharing] = useState(false);
    // Sound, music and speed — the bar's switches, unlocked by the first press.
    const { muted, toggleMuted, musicOn, toggleMusic, fast, toggleFast } = useBattleSound();
    const [startedRunId, setStartedRunId] = useState(null);
    const startedRunRef = useRef(null);
    startedRunRef.current = startedRunId;
    // The way in and the way out (utils/championMoments.js): the screen
    // powering on, the Hall of Fame or the blackout after a battle played
    // here, the screen powering off on the way back to the room. Drawn into
    // the DS screen itself through a portal.
    const [moment, setMoment] = useState(null);
    const [screenEl, setScreenEl] = useState(null);
    const [nextRises, setNextRises] = useState(false);
    const poweredOn = useRef(false);
    // While a battle is on screen, ⌘K looks things up in a panel beside it
    // instead of leaving it (QuickLookPanel).
    useQuickLookMode(stage === 'battle' || stage === 'transition');
    const arenaInput = useRef(null);
    const screenInput = useRef(null);

    useDocumentMeta({ title: t('challenge.title'), description: t('challenge.metaDescription'), path: '/challenge' });

    // Load on arrival and whenever the account changes (another uid wipes the
    // previous one's state; a guest who signs in keeps theirs).
    const lastUser = useRef(null);
    useEffect(() => {
        if (!isAuthReady || !userId) return;
        if (lastUser.current && lastUser.current !== userId) reset();
        lastUser.current = userId;
        load();
    }, [isAuthReady, userId, isAnonymous, load, reset]);

    const placed = useRef(false);

    // `?champion=blue` opens on that champion (a link from the "next champion" card or a post).
    const [searchParams, setSearchParams] = useSearchParams();
    const askedChampion = searchParams.get('champion');
    const [hintDismissed, setHintDismissed] = useState(false);
    // Both champions stand in the room; walking up to one makes the screen theirs.
    const switchChampion = useCallback(async (id) => {
        if (id === useChampionChallengeStore.getState().championId) return true;
        setStartedRunId(null);
        setHintDismissed(false);
        setSearchParams((params) => {
            const next = new URLSearchParams(params);
            next.set('champion', id);
            return next;
        }, { replace: true });
        return selectChampion(id);
    }, [selectChampion, setSearchParams]);
    useEffect(() => {
        if (isChampion(askedChampion) && askedChampion !== useChampionChallengeStore.getState().championId) {
            selectChampion(askedChampion);
            placed.current = false;
        }
    }, [askedChampion, selectChampion]);

    // `?board=daily|free` and `?view=ranking` (2026-11-12, the Home's "Batalhar:
    // Seu time"): a link that knows which battle it means skips the walk — the
    // team picker opens on that board, or the ranking opens on it. Read once,
    // then dropped from the address, so a reload starts in the room as usual.
    const askedBoard = LINK_BOARDS.includes(searchParams.get('board')) ? searchParams.get('board') : null;
    const askedView = searchParams.get('view') === 'ranking' ? 'ranking' : null;
    const [linkedBoard, setLinkedBoard] = useState(null);

    // First answer: a battle in progress resumes at once; a link to a board
    // opens its picker; anything else starts in the room. Picking another
    // champion places the screen again, from their answer — and a link for
    // another champion waits for that champion's day.
    useEffect(() => {
        if (!challenge.hasLoaded || placed.current || !challenge.day) return;
        if (isChampion(askedChampion) && askedChampion !== championId) return;
        placed.current = true;
        const linked = askedBoard || askedView;
        if (linked) {
            setSearchParams((params) => {
                const next = new URLSearchParams(params);
                next.delete('board');
                next.delete('view');
                return next;
            }, { replace: true });
        }
        if (challenge.run?.status === 'active' && !isAnonymous) {
            setStage('battle');
            return;
        }
        if (askedBoard) setLinkedBoard(askedBoard);
        if (askedView === 'ranking') setShowRanks(true);
        else if (askedBoard) setStage(isAnonymous ? 'gate' : 'pick');
    }, [challenge.hasLoaded, challenge.day, challenge.run, isAnonymous, askedChampion, championId, askedBoard, askedView, setSearchParams]);

    // A guest who signs in at the gate goes on to choose a team.
    useEffect(() => {
        if (stage === 'gate' && !isAnonymous && challenge.hasLoaded) setStage('pick');
    }, [stage, isAnonymous, challenge.hasLoaded]);

    // Last week's podium (2026-11-12): it opens by itself once per week, on the
    // first visit after the season closed — only for a trainer who plays the
    // Challenge, only in the room (never over a battle, a picker or a link
    // that asked for something else). After that it is the ranking's line.
    const weeklyRecap = useWeeklyRecap(isAnonymous ? null : userId);
    const { isDue: recapDue, markSeen: markRecapSeen } = weeklyRecap;
    const playsChallenge = !isAnonymous && (challenge.stats?.played ?? 0) > 0;
    useEffect(() => {
        if (!recapDue || !playsChallenge || stage !== 'arena' || showRanks || !placed.current) return;
        if (challenge.run?.status === 'active') return;
        markRecapSeen();
        setShowRecap(true);
    }, [recapDue, playsChallenge, stage, showRanks, challenge.run, markRecapSeen]);
    const openRecap = useCallback(() => {
        setShowRanks(false);
        setShowRecap(true);
    }, []);

    // The day turns while the page is open: fetch the new team.
    const { nextResetAt } = challenge;
    useEffect(() => {
        if (!nextResetAt) return undefined;
        const delay = nextResetAt - Date.now() + 1500;
        if (delay > 2 ** 31 - 1) return undefined;
        const timer = setTimeout(load, Math.max(1000, delay));
        return () => clearTimeout(timer);
    }, [nextResetAt, load]);

    const championName = challenge.day?.championName || CHAMPION_NAMES[championId] || 'Cynthia';
    // Her six before the battle: nothing revealed yet.
    const dossier = useMemo(() => championRoster([], challenge.day?.lineup || []), [challenge.day]);
    // The first battle with the Time do dia and the first with your own team each
    // count for their own board; after that, that board's battles are practice.
    const officials = challenge.officials || { daily: challenge.official, free: null };
    const dailyDone = Boolean(officials.daily && officials.daily.status !== 'active');
    const freeDone = Boolean(officials.free && officials.free.status !== 'active');
    const practice = useMemo(() => ({ daily: dailyDone, free: freeDone }), [dailyDone, freeDone]);
    const officialDone = dailyDone || freeDone;

    const baseDialogue = useMemo(() => {
        // "I am Cynthia, the Champion" is gendered in Portuguese: each champion has their own.
        const greet = t(championId === 'cynthia' ? 'challenge.arena.greet1' : `challenge.champions.${championId}.arena.greet1`, { name: championName });
        if (isAnonymous) return [greet, t('challenge.arena.guest')];
        if (practice.daily && practice.free) return [t('challenge.arena.rematch1'), t('challenge.arena.rematch2')];
        // One board played: the other one still counts today.
        if (officialDone) {
            return [t('challenge.arena.rematch1'), t('challenge.arena.otherBoard', { board: t(`challenge.ranking.${practice.daily ? 'free' : 'daily'}`) })];
        }
        return [greet, t('challenge.arena.greet2')];
    }, [isAnonymous, practice, officialDone, championId, championName, t]);
    // A champion with a Mega of the day (Steven) names it right after the first line.
    const dayMega = challenge.day?.mega || null;
    const dialogue = useMemo(() => (dayMega
        ? [baseDialogue[0], t(`challenge.champions.${championId}.arena.mega`, { mega: megaDisplayName(dayMega.forme), stone: dayMega.stone }), ...baseDialogue.slice(1)]
        : baseDialogue), [baseDialogue, dayMega, championId, t]);

    // Who you beat today: a ✓ on their plate in the room.
    const beaten = useMemo(() => (challenge.champions || []).filter((c) => c.won).map((c) => c.id), [challenge.champions]);
    // The Megas of the day, by champion: drawn beside their trainer before the walk.
    const megas = useMemo(() => Object.fromEntries((challenge.champions || [])
        .filter((c) => c.mega?.forme).map((c) => [c.id, c.mega.forme])), [challenge.champions]);

    // Another champion waiting: for a trainer who has beaten this one (ever) and
    // hasn't played the other today.
    const nextChampion = useMemo(() => {
        if (isAnonymous || !challenge.champions) return null;
        const here = challenge.champions.find((c) => c.id === championId);
        if (!here?.won && !(challenge.stats?.wins > 0)) return null;
        return challenge.champions.find((c) => c.id !== championId && !c.played) || null;
    }, [isAnonymous, challenge.champions, challenge.stats, championId]);

    // Reaching a champion: their day first (their lines depend on what you played
    // against them), then their dialogue — or straight back into a battle in progress.
    const handleArrive = useCallback(async (id) => {
        const ok = await switchChampion(id);
        if (!ok) {
            arenaInput.current?.release?.();
            return;
        }
        if (useChampionChallengeStore.getState().run?.status === 'active' && !isAnonymous) {
            setStage('battle');
            return;
        }
        setStage('dialogue');
    }, [switchChampion, isAnonymous]);
    const hintToasted = useRef(new Set());
    useEffect(() => {
        if (layout !== 'single' || stage !== 'arena' || !nextChampion) return;
        const key = `${championId}>${nextChampion.id}`;
        if (hintToasted.current.has(key)) return;
        hintToasted.current.add(key);
        toast.info(t('challenge.hint.title', { name: nextChampion.name }), {
            description: t('challenge.hint.body', { beaten: championName, name: nextChampion.name }),
            actions: [{ label: t('challenge.hint.go', { name: nextChampion.name }), onClick: () => arenaInput.current?.skip?.(nextChampion.id) }],
        });
    }, [layout, stage, nextChampion, championId, championName, t]);

    const handleDialogueDone = useCallback(() => setStage(isAnonymous ? 'gate' : 'pick'), [isAnonymous]);

    // The team the last battle started with: the rematch reuses it in one tap.
    const lastTeamRef = useRef(null);
    const handleStart = async (team, isPractice, { rematch = false, gameType: asType } = {}) => {
        const ok = await start({ practice: isPractice, team, trainerName: trainerDisplayName(), rematch, gameType: asType });
        if (!ok) return;
        lastTeamRef.current = team;
        useAuthStore.getState().markJourney('challengePlayed');
        // Only a battle started here plays its opening; a resumed one picks up where it was.
        setStartedRunId(useChampionChallengeStore.getState().run?.runId || null);
        // The VS card plays over the room; it hands over to the battle when it leaves.
        setStage('transition');
    };
    const handleVersusDone = useCallback(() => setStage('battle'), []);
    // The VS card's chunk, a step before it is needed.
    useEffect(() => {
        if (stage === 'pick') preloadVersus();
    }, [stage]);

    // The two sides of the VS card: you (your avatar, title and level, the
    // streak) and her (the day's difficulty).
    const myAvatar = useAuthStore(useShallow((s) => s.publicAvatar()));
    const streak = challenge.stats?.streak || 0;
    const difficultyLabel = championDifficulty(t, championId, challenge.day?.difficulty);
    const myBadges = useMemo(
        () => (streak > 0 ? [{ icon: 'flame', label: t('challenge.streak', { count: streak }) }] : []),
        [streak, t],
    );
    // "CAMPEÃ" is Cynthia's: another champion carries their own title.
    const championTitle = t(championId === 'cynthia' ? 'battle.stage.champion' : `challenge.champions.${championId}.title`);
    const championBadges = useMemo(() => [
        { icon: 'crown', label: championTitle },
        ...(difficultyLabel ? [{ icon: 'chevrons', label: difficultyLabel }] : []),
        // A double battle says so on the VS card, where the walk ends.
        ...(gameType === 'doubles' ? [{ icon: 'swords', label: t('battle.doubles') }] : []),
    ], [difficultyLabel, championTitle, gameType, t]);
    const versusMe = useVersusSide(userId, {
        name: trainerDisplayName(),
        tag: t('battle.stage.you'),
        avatar: myAvatar,
        badges: myBadges,
    });
    const versusChampion = useMemo(() => ({
        name: championName,
        tag: championTitle,
        subtitle: difficultyLabel,
        portrait: { src: art.versus, kind: 'trainer' },
        badges: championBadges,
    }), [championName, championTitle, difficultyLabel, championBadges, art.versus]);

    // After the result has landed, so the coffee never covers the outcome. Held
    // in a ref: leaving the result (or the page) cancels it.
    const nudgeTimerRef = useRef(0);
    const enterResult = useCallback(() => {
        setStage('result');
        window.clearTimeout(nudgeTimerRef.current);
        nudgeTimerRef.current = window.setTimeout(() => nudgeSupport('challenge'), 2500);
        // An official result may have earned a challenge badge (Coroa Dupla, the
        // champions' journey…): read the runs again and celebrate what this
        // battle unlocked — the badge takes the coffee's moment.
        const { run: ended } = useChampionChallengeStore.getState();
        if (!ended || ended.practice) return;
        refreshChallengeRecord(useAuthStore.getState().userId).then(({ before, after }) => {
            const [earned] = challengeBadgesEarned(before, after);
            if (earned && celebrateBadgeOnce(earned)) {
                window.clearTimeout(nudgeTimerRef.current);
                cancelSupportNudge();
            }
        });
    }, []);
    // A battle played here ends on its finale (the Hall of Fame for an official
    // win, the blackout for a loss), and the result follows when it hands over.
    // The day's other moments (a full day of games) wait their turn.
    const handleFinished = useCallback(() => {
        const finale = reducedMotion ? null : finaleFor(useChampionChallengeStore.getState().run, startedRunRef.current);
        if (!finale) { enterResult(); return; }
        holdMoments((finale === 'hall' ? CHAMPION_MOMENTS.hall : CHAMPION_MOMENTS.blackout) + 900);
        setNextRises(true);
        setMoment(finale);
    }, [enterResult, reducedMotion]);
    const finishFinale = useCallback(() => {
        setMoment(null);
        enterResult();
    }, [enterResult]);

    // Where the moments draw: the screen the console shows now (the room's, the
    // battle's, the result's) — a new one whenever the view switches branch.
    const hasDay = Boolean(challenge.day);
    useLayoutEffect(() => {
        setScreenEl(document.querySelector('.challenge-view .ds-screen.is-main, .challenge-view .ds-screen.is-top'));
    }, [stage, layout, moment, challenge.status, hasDay]);
    // The first screen of a visit powers on — only when it is the room.
    useEffect(() => {
        if (!screenEl || poweredOn.current) return;
        poweredOn.current = true;
        if (!reducedMotion && (stage === 'arena' || stage === 'dialogue')) setMoment('powerOn');
    }, [screenEl, stage, reducedMotion]);
    const backToRoom = useCallback(() => {
        setStage('arena');
        setMoment(reducedMotion ? null : 'powerOn');
    }, [reducedMotion]);
    // "Face Blue" from a win's result: back to the room, then straight to them.
    const walkToRef = useRef(null);
    useEffect(() => {
        if (stage !== 'arena' || !walkToRef.current) return undefined;
        const id = walkToRef.current;
        walkToRef.current = null;
        const timer = window.setTimeout(() => arenaInput.current?.skip?.(id), reducedMotion ? 0 : 700);
        return () => window.clearTimeout(timer);
    }, [stage, reducedMotion]);
    let momentNode = null;
    if (moment === 'powerOn') momentNode = <DsPowerOn origin={irisOrigin(CHAMPION_ROOM)} onDone={() => setMoment(null)} />;
    else if (moment === 'powerOff') momentNode = <DsPowerOff onDone={backToRoom} />;
    else if (moment === 'hall') momentNode = <DsHallOfFame team={hallTeam(challenge.run?.lines || [])} date={hallDate(challenge.dayKey)} onDone={finishFinale} />;
    else if (moment === 'blackout') momentNode = <DsBlackout championName={championName} onDone={finishFinale} />;
    const momentPortal = momentNode && screenEl ? createPortal(momentNode, screenEl) : null;
    useEffect(() => {
        if (stage === 'result') return undefined;
        window.clearTimeout(nudgeTimerRef.current);
        cancelSupportNudge();
        return undefined;
    }, [stage]);
    useEffect(() => () => {
        window.clearTimeout(nudgeTimerRef.current);
        cancelSupportNudge();
    }, []);

    // One keyboard for the console; each stage takes it in turn.
    useConsoleInput({
        enabled: stage !== 'battle',
        onAction: (action) => {
            // The ranking sheet is a dialog: it owns the keyboard while open (useConsoleInput).
            if (stage === 'arena' || stage === 'dialogue') arenaInput.current?.onAction?.(action);
            else screenInput.current?.onAction?.(action);
        },
        onRelease: (action) => arenaInput.current?.onRelease?.(action),
    });
    const route = (action) => {
        if (stage === 'arena' || stage === 'dialogue') arenaInput.current?.onAction?.(action);
        else screenInput.current?.onAction?.(action);
    };

    const { hours, minutes } = timeUntil(nextResetAt);
    // A phone's bar is one row: crown · clock · Ranking · ⋯ — the streak and the
    // three switches live in the ⋯ menu (ConsoleMoreMenu); a desktop keeps them out.
    const phone = layout !== 'single';
    const hasStreak = !isAnonymous && challenge.stats?.streak > 0;
    const streakChip = hasStreak && (
        <span className="ds-chip">
            <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {t('challenge.streak', { count: challenge.stats.streak })}
        </span>
    );
    const streakFact = hasStreak
        ? [{ id: 'streak', icon: <Flame aria-hidden="true" />, label: t('challenge.streak', { count: challenge.stats.streak }) }]
        : [];
    const bar = (
        <>
            {/* The day's difficulty, under the names of the champion last faced; a
                phone keeps the crown (the label is on the VS card). */}
            <span className="ds-chip is-accent" title={difficultyLabel || championName}>
                <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="ds-chip__long">{difficultyLabel || championName}</span>
            </span>
            {nextResetAt && (
                // A phone gets the short form: one row of chips has to fit above the screens.
                <span className="ds-chip" title={t('challenge.nextIn', { hours, minutes })}>
                    <Clock className="w-3.5 h-3.5 shrink-0 ds-chip__short" aria-hidden="true" />
                    <span className="ds-chip__long">{t('challenge.nextIn', { hours, minutes })}</span>
                    <span className="ds-chip__short">{t('challenge.nextInShort', { hours, minutes })}</span>
                </span>
            )}
            {!phone && streakChip}
            {/* The island lives here on the console (2026-11-17): floating, it would sit on the controls. */}
            <IslandChip />
            <span className="ds-console__spacer" />
            {/* After today's win: the moment tomorrow's team is worth a nudge. */}
            <ReminderOffer variant="chip" topic="challenge" active={challenge.run?.status === 'won' && !challenge.run?.practice} />
            {/* A phone has no rail: the ranking stays one tap away, in battle too. */}
            {(phone || stage !== 'battle') && stage !== 'transition' && !railsOn && (
                <button
                    type="button"
                    className="ds-chip is-button"
                    aria-pressed={showRanks}
                    onClick={() => setShowRanks((value) => !value)}
                    aria-label={t('challenge.ranking.chip')}
                    title={t('challenge.ranking.chip')}
                >
                    <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className={phone ? '' : 'ds-chip__long'}>{t('challenge.ranking.chip')}</span>
                </button>
            )}
            <ConsoleSoundControls
                phone={phone}
                musicOn={musicOn}
                muted={muted}
                fast={fast}
                onMusic={toggleMusic}
                onMuted={toggleMuted}
                onFast={toggleFast}
                facts={streakFact}
            />
        </>
    );

    if (!challenge.hasLoaded) {
        // Auth settled with nobody signed in (the anonymous sign-in failed, or a
        // crawler): load() never runs, so the room would wait forever.
        const noSession = isAuthReady && !userId;
        return (
            <div className="challenge-view">
                {noSession ? (
                    <EmptyState mascot="error"
                        title={t('challenge.loadErrorTitle')}
                        message={t('challenge.errors.noSession')}
                        action={{ label: t('challenge.retry'), onClick: () => window.location.reload() }}
                    />
                ) : challenge.status === 'error' ? (
                    <EmptyState mascot="error"
                        title={t('challenge.loadErrorTitle')}
                        message={t(`challenge.errors.${challenge.loadError === 'offline' ? 'offline' : 'server'}`)}
                        action={{ label: t('challenge.retry'), onClick: load }}
                    />
                ) : (
                    <ChallengeLoader championId={championId} championName={championName} />
                )}
            </div>
        );
    }

    // The day's ranking, on the board of today's official run: a side rail where
    // there is room beside the screen, an app sheet over the page where there is not.
    const defaultBoard = linkedBoard || (challenge.official?.result?.board) || (challenge.run?.teamSource === 'saved' ? 'free' : 'daily');
    const recordStats = isAnonymous ? null : challenge.stats;
    const rankingSheet = showRanks && !railsOn && (
        <ChallengeRankingSheet
            ranksByChampion={challenge.ranksByChampion}
            championId={championId}
            gameType={gameType}
            showDoubles={doublesOpen}
            officialsByGameType={challenge.officialsByGameType}
            note={difficultyLabel}
            defaultBoard={defaultBoard}
            stats={recordStats}
            onClose={() => setShowRanks(false)}
            onOpenRecap={weeklyRecap.hasRecap ? openRecap : null}
        />
    );
    const ranksRail = railsOn && (
        <ChallengeRanking
            key={championId}
            ranksByChampion={challenge.ranksByChampion}
            championId={championId}
            gameType={gameType}
            showDoubles={doublesOpen}
            officialsByGameType={challenge.officialsByGameType}
            defaultBoard={defaultBoard}
            stats={recordStats}
            onOpenRecap={weeklyRecap.hasRecap ? openRecap : null}
        />
    );
    const recapDialog = (
        <>
            {showRecap && weeklyRecap.recaps && (
                <Suspense fallback={null}>
                    <WeeklyRecapDialog weekKey={weeklyRecap.weekKey} recaps={weeklyRecap.recaps} championId={championId} onClose={() => setShowRecap(false)} />
                </Suspense>
            )}
            {showStrip && challenge.run && (
                <Suspense fallback={null}>
                    <BattleStripDialog
                        run={challenge.run}
                        championId={championId}
                        championName={championName}
                        dayKey={challenge.dayKey}
                        difficulty={challenge.day?.difficulty}
                        streak={challenge.stats?.streak || 0}
                        onClose={() => setShowStrip(false)}
                    />
                </Suspense>
            )}
        </>
    );
    const railsWith = (start) => (railsOn ? { mode: railMode, start, end: ranksRail } : null);

    if ((stage === 'battle' || stage === 'result') && challenge.run) {
        if (stage === 'result') {
            const hasChart = (challenge.run.winChanceCurve || challenge.run.result?.winChanceCurve)?.length > 1;
            const report = hasChart ? (
                <DsBattleReport run={challenge.run} championName={championName} />
            ) : (
                <DsArena
                    key="result-room"
                    mode="frozen"
                    championName={championName}
                    championId={championId}
                    beaten={beaten}
                    megas={megas}
                    inputRef={arenaInput}
                    reducedMotion={reducedMotion}
                    startAtChampion
                />
            );
            // Share posts the official result to today's Diário do dia in one
            // press, as the PokéPuzzle does (postToDiary reports its own failures).
            const share = async () => {
                if (isSharing) return;
                const run = challenge.run;
                const outcome = run.result || {};
                setIsSharing(true);
                try {
                    // Into the Diário do dia, where the day's results meet (2026-11-06).
                    const ok = await useForumStore.getState().postToDiary({
                        sharedChallenge: buildChallengeShare({
                            dayKey: challenge.dayKey,
                            championId,
                            difficulty: challenge.day?.difficulty,
                            status: run.status,
                            result: outcome,
                            streak: challenge.stats?.streak || 0,
                            place: outcome.place || null,
                            board: outcome.board || null,
                            curve: run.winChanceCurve || outcome.winChanceCurve || [],
                        }),
                    });
                    if (ok) {
                        toast.success(t('challenge.share.posted'));
                        track('challenge_share', { champion: championId, board: outcome.board || 'daily' });
                    }
                } finally {
                    setIsSharing(false);
                }
            };
            // A rematch is always practice: this battle already used its board's official.
            const run = challenge.run;
            const rematchTeam = run.teamSource === 'daily' ? { source: 'daily' } : (lastTeamRef.current?.source === 'saved' ? lastTeamRef.current : null);
            const leave = () => {
                setNextRises(false);
                if (reducedMotion) backToRoom();
                else setMoment('powerOff');
            };
            const near = run.status === 'lost' ? nearMiss(run.lines || [], { teamSize: challenge.day?.lineup?.length || 6 }) : null;
            const result = (
                <DsResult
                    run={challenge.run}
                    stats={challenge.stats}
                    inputRef={screenInput}
                    onRematch={rematchTeam && !isAnonymous ? () => handleStart(rematchTeam, true, { rematch: true, gameType: challenge.run?.gameType }) : null}
                    next={nextChampion ? { name: nextChampion.name, onGo: () => { walkToRef.current = nextChampion.id; leave(); } } : null}
                    nearMissLine={near ? t(near.key, near.params) : null}
                    onPractice={() => setStage('pick')}
                    onShare={challenge.run.practice ? undefined : share}
                    isSharing={isSharing}
                    // Back to the room — where another champion may be waiting.
                    onBack={leave}
                    // The comic strip and a friend's duel (social-heart C5) live in the result, not the bar.
                    extras={[
                        // Beaten by the Mega of the day: a team built against it (F2 · B5).
                        ...(run.status === 'lost' && challenge.day?.mega?.stone
                            ? [{ id: 'counter', icon: <Hammer aria-hidden="true" />, label: t('challenge.result.counter', { mega: megaDisplayName(challenge.day.mega.forme) }), onClick: () => navigate(counterTeamLink(challenge.day.mega.stone, championId)) }]
                            : []),
                        ...(challenge.run?.lines?.length > 0
                            ? [{ id: 'strip', icon: <GalleryHorizontal aria-hidden="true" />, label: t('challenge.strip.chip'), onClick: () => setShowStrip(true) }]
                            : []),
                        ...(!isAnonymous
                            ? [{ id: 'friend', icon: <Swords aria-hidden="true" />, label: t('challenge.result.challengeFriend'), onClick: () => navigate('/battles?new=1') }]
                            : []),
                    ]}
                />
            );
            const teams = railsOn && railTeams(challenge.run.lines || [], challenge.day?.lineup || []);
            return (
                <div className="challenge-view" ref={viewRef}>
                    {momentPortal}
                    {layout === 'single' ? (
                        <DsConsole
                            layout="single"
                            label={t('challenge.title')}
                            bar={bar}
                            rails={railsWith(teams && (
                                <ChallengeTeamsRail title={t('challenge.rail.yourTeam')} mine={teams.mine} foe={teams.foe} championName={championName} />
                            ))}
                            // The chart above, the outcome and the next step in a strip below it.
                            screen={(
                                <>
                                    {hasChart ? <div className="bw-result"><div className="bw-result__report">{report}</div>{result}</div> : result}
                                </>
                            )}
                        />
                    ) : (
                        <DsConsole
                            label={t('challenge.title')}
                            bar={bar}
                            top={report}
                            bottom={result}
                            onAction={route}
                            onRelease={() => {}}
                            controls={false}
                        />
                    )}
                    {/* The battle is over: the day's next game is one tap away (2026-11-15). */}
                    <div className={nextRises ? 'challenge-next-rise' : undefined}>
                        <NextGameCard game="pokepuzzle" from="challenge" />
                    </div>
                    {rankingSheet}
                    {recapDialog}
                </div>
            );
        }
        return (
            <div className="challenge-view" ref={viewRef}>
                    {momentPortal}
                <DsBattleStage
                    key={challenge.run.runId}
                    run={challenge.run}
                    lineup={challenge.day?.lineup || []}
                    events={challenge.events}
                    eventsBase={challenge.eventsBase}
                    pending={challenge.pending}
                    championName={championName}
                    championSprite={art.battle}
                    stats={challenge.stats}
                    nextResetAt={nextResetAt}
                    playIntro={challenge.run.runId === startedRunId}
                    fast={fast}
                    reducedMotion={reducedMotion}
                    bar={bar}
                    rails={railsOn ? { mode: railMode, end: ranksRail } : null}
                    onChoose={choose}
                    onForfeit={forfeit}
                    onFinished={handleFinished}
                />
                {recapDialog}
            </div>
        );
    }

    // The room: walking, the encounter, choosing a team, the gate.
    const atChampion = stage === 'pick' || stage === 'gate' || stage === 'transition';
    let bottom = (
        <DsPoketch
            team={dailyMembers.map((m) => ({ species: m.species }))}
            foe={dossier}
            championName={championName}
            nextResetAt={nextResetAt}
            stats={challenge.stats}
            todayStatus={challenge.official?.status || 'none'}
        />
    );
    // On a phone the card takes the bottom screen; on a desktop it would cover the
    // room where both champions stand, so it is a toast there (below, once a visit).
    const hint = layout !== 'single' && stage === 'arena' && nextChampion && !hintDismissed && (
        <DsChampionHint
            beatenName={championName}
            nextName={nextChampion.name}
            // Walks you to them: the room is where you choose.
            onGo={() => arenaInput.current?.skip?.(nextChampion.id)}
            onDismiss={() => setHintDismissed(true)}
        />
    );
    if (hint) bottom = hint;
    if (stage === 'gate') bottom = <DsSignInGate championName={championName} onCancel={() => setStage('arena')} />;
    if (stage === 'pick' || stage === 'transition') {
        bottom = (
            <DsTeamPicker
                savedTeams={savedTeams}
                dailyMembers={dailyMembers}
                gameType={doublesOpen ? gameType : null}
                onGameType={doublesOpen ? selectGameType : null}
                practice={practice}
                championName={championName}
                isStarting={challenge.isStarting}
                teamErrors={challenge.teamErrors}
                onStart={handleStart}
                onCancel={() => setStage('arena')}
                inputRef={screenInput}
                initialBoard={linkedBoard}
            />
        );
    }

    const room = (
        <>
            <DsArena
                mode={stage === 'arena' ? 'walk' : stage === 'dialogue' ? 'dialogue' : 'frozen'}
                dialogue={dialogue}
                championName={championName}
                championId={championId}
                beaten={beaten}
                megas={megas}
                inputRef={arenaInput}
                onArrive={handleArrive}
                onDialogueDone={handleDialogueDone}
                reducedMotion={reducedMotion}
                startAtChampion={atChampion}
            />
        </>
    );
    const transition = stage === 'transition' && (
        <DsVersusLazy left={versusMe} right={versusChampion} variant="champion" reducedMotion={reducedMotion} onDone={handleVersusDone} />
    );

    if (layout === 'single') {
        // One screen: the room, and the choice of team (or the gate) opening over it as a menu.
        const menu = ((stage === 'gate' || stage === 'pick' || stage === 'transition' || hint) && bottom);
        return (
            <div className="challenge-view" ref={viewRef}>
                    {momentPortal}
                <DsConsole
                    layout="single"
                    label={t('challenge.title')}
                    bar={bar}
                    rails={railsWith(railsOn && (
                        <ChallengeTeamsRail
                            title={t('challenge.rail.dailyTeam')}
                            mine={dailyMembers.map((m) => ({ species: m.species }))}
                            foe={dossier}
                            championName={championName}
                        />
                    ))}
                    screen={(
                        <>
                            {room}
                            {/* The gate is a few lines: a box at the foot of the room, the
                                champion still in view above it — not a full screen of void. */}
                            {menu && <div className={`bw-overlay is-menu ${stage === 'gate' ? 'is-compact' : ''}`}>{menu}</div>}
                            {transition}
                        </>
                    )}
                />
                {rankingSheet}
                {recapDialog}
            </div>
        );
    }

    return (
        <div className="challenge-view" ref={viewRef}>
                    {momentPortal}
            <DsConsole
                label={t('challenge.title')}
                bar={bar}
                top={<>{room}{transition}</>}
                bottom={bottom}
                onAction={route}
                onRelease={(action) => arenaInput.current?.onRelease?.(action)}
                controls={stage === 'arena' || stage === 'dialogue'}
            />
            {rankingSheet}
            {recapDialog}
        </div>
    );
}

