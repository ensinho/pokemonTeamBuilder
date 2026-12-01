import { useState, useEffect, useMemo, useCallback } from 'react';
import { collection, collectionGroup, getCountFromServer, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { appId } from '../constants/firebase';
import { useAuthStore } from '../store/useAuthStore';
import { useQuizRunsStore } from '../store/useQuizRunsStore';
import { useCategoryGuesserStore } from '../store/useCategoryGuesserStore';
import { useFirestoreTeamsStore } from '../store/useFirestoreTeamsStore';
import { useActiveTeamStore } from '../store/useActiveTeamStore';
import { useFriendsStore } from '../store/useFriendsStore';
import { useBattlesStore } from '../store/useBattlesStore';
import { BADGES_LIST, BADGES_BY_ID, getBadgeById } from '../constants/badges';
import { evaluateJourneys, evaluatePersonaJourneys } from '../utils/journeys';
import { computeTrainerXp } from '../utils/trainerLevel';
import { useRewardsStore } from '../store/useRewardsStore';
import { useChallengeRecord } from '../services/challengeRecord';
import {
    CELEBRATED_BADGES_KEY,
    mergeCelebratedBadges,
    normalizeCelebratedBadges,
    pickBadgeToCelebrate,
} from '../utils/celebratedBadges';

const JOURNEY_BADGE_IDS = BADGES_LIST.filter((badge) => badge.category === 'journey').map((badge) => badge.id);

const getCelebratedBadges = () => {
    const fromStore = useAuthStore.getState().celebratedBadges || [];
    if (typeof window === 'undefined') return new Set(normalizeCelebratedBadges(fromStore));
    try {
        const raw = localStorage.getItem(CELEBRATED_BADGES_KEY);
        const fromLocal = raw ? JSON.parse(raw) : [];
        return new Set(mergeCelebratedBadges(fromLocal, fromStore));
    } catch (_) {
        return new Set(normalizeCelebratedBadges(fromStore));
    }
};

const markBadgeCelebrated = (badgeIds) => {
    const ids = Array.isArray(badgeIds) ? badgeIds : [badgeIds];
    if (ids.length === 0) return;
    useAuthStore.getState().markCelebratedBadges?.(ids);
    if (typeof window === 'undefined') return;
    try {
        const set = getCelebratedBadges();
        ids.forEach((id) => { if (id) set.add(id); });
        localStorage.setItem(CELEBRATED_BADGES_KEY, JSON.stringify(Array.from(set)));
    } catch (_) { /* ignore */ }
};

/**
 * Celebrate one badge now — for something the trainer just did — once ever
 * on this device. The hook's `celebrateBadge` is this; a view that only needs
 * the celebration (the Champion Challenge's result) calls it without mounting
 * the hook's listeners.
 */
export const celebrateBadgeOnce = (badgeId) => {
    const badge = getBadgeById(badgeId);
    if (!badge || getCelebratedBadges().has(badge.id)) return false;
    markBadgeCelebrated(badge.id);
    useAuthStore.getState().setNewlyUnlockedBadge(badge);
    return true;
};

// The user's own forum messages, counted on the server (an aggregation is one
// read per 1000 docs, never a download). Cached per user for a minute so the
// several views that mount this hook don't each re-ask. Needs the
// `{path=**}/messages` collection-group rule and the `createdBy` index in
// firestore.rules / firestore.indexes.json; until those are deployed the
// count fails quietly and the forum badges read 0.
const FORUM_COUNT_TTL_MS = 60 * 1000;
const forumCountCache = { userId: null, count: null, at: 0, pending: null };

const fetchForumMessageCount = async (userId) => {
    const fresh = forumCountCache.userId === userId && Date.now() - forumCountCache.at < FORUM_COUNT_TTL_MS;
    if (fresh && forumCountCache.count !== null) return forumCountCache.count;
    if (forumCountCache.userId === userId && forumCountCache.pending) return forumCountCache.pending;

    const pending = getCountFromServer(
        query(collectionGroup(db, 'messages'), where('createdBy', '==', userId))
    )
        .then((snap) => {
            const count = snap.data().count || 0;
            Object.assign(forumCountCache, { userId, count, at: Date.now(), pending: null });
            return count;
        })
        .catch((err) => {
            Object.assign(forumCountCache, { userId, at: Date.now(), pending: null });
            // Logged whole: a missing index's message carries the console link
            // that creates it in one click.
            console.warn('Forum message count unavailable:', err?.code, err?.message || err);
            return forumCountCache.count ?? 0;
        });
    Object.assign(forumCountCache, { userId, pending });
    return pending;
};

/**
 * Normalizes a puzzle key/docId to a consistent date/session identifier.
 */
const normalizePuzzleKey = (keyOrId) => {
    if (!keyOrId) return null;
    let clean = keyOrId;
    if (clean.includes(':')) {
        const parts = clean.split(':');
        clean = parts[parts.length - 1]; // e.g. "2026-6-18" or "ongoing"
    }
    if (clean.startsWith('daily_')) {
        clean = clean.slice('daily_'.length);
    }
    return clean;
};

/**
 * Scans localStorage for all won PokePuzzle sessions across all user/guest namespaces.
 */
export const getLocalWonPuzzleKeys = () => {
    const wonKeys = new Set();
    if (typeof window === 'undefined') return wonKeys;
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.startsWith('ptb:pokepuzzle:') || key.startsWith('pokepuzzle:'))) {
                try {
                    const raw = localStorage.getItem(key);
                    if (raw) {
                        const data = JSON.parse(raw);
                        if (data && data.gameStatus === 'WON') {
                            const normalized = normalizePuzzleKey(key);
                            if (normalized) wonKeys.add(normalized);
                        }
                    }
                } catch (_) { /* ignore */ }
            }
        }
    } catch (_) { /* ignore */ }
    return wonKeys;
};

/**
 * useTrainerBadges - Hook to inspect, calculate, and manage trainer achievements and badges.
 * Automatically accounts for all past historical records from Firestore and localStorage.
 */
// One empty list for a store that has none yet, so the memos below stay put.
const NO_RUNS = Object.freeze([]);

export function useTrainerBadges(extraStats = {}) {
    const userId = useAuthStore((s) => s.userId);
    const streak = useAuthStore((s) => s.streak);
    const activeDays = useAuthStore((s) => s.activeDays);
    const savedTeams = useFirestoreTeamsStore((s) => s.savedTeams);
    const teamsCount = savedTeams?.length || 0;
    const favoritesCount = useFirestoreTeamsStore((s) => s.favoritePokemons?.size || 0);
    const [forumMessages, setForumMessages] = useState(0);
    const selectedBadgeId = useAuthStore((s) => s.selectedBadgeId);
    const setSelectedBadgeId = useAuthStore((s) => s.setSelectedBadgeId);
    const setNewlyUnlockedBadge = useAuthStore((s) => s.setNewlyUnlockedBadge);
    // What the journeys read beyond the counters (utils/journeys.js). Friends
    // and battles are listened to by the shell already; this only reads them.
    const greetingPokemonId = useAuthStore((s) => s.greetingPokemonId);
    const isAnonymous = useAuthStore((s) => s.isAnonymous);
    const journeyMarks = useAuthStore((s) => s.journeyMarks);
    const badgeCase = useAuthStore((s) => s.badgeCase);
    const currentTeam = useActiveTeamStore((s) => s.currentTeam);
    const friendsCount = useFriendsStore((s) => s.friends?.length || 0);
    const battlesCount = useBattlesStore((s) => s.battles?.length || 0);
    // The Champion Challenge, from the trainer's own official runs (one read a session).
    const challenge = useChallengeRecord(userId, isAnonymous);

    // Generation Quiz & Category Guesser stores
    const genQuizRuns = useQuizRunsStore((s) => s.quizRuns) || NO_RUNS;
    const catQuizRuns = useCategoryGuesserStore((s) => s.quizRuns) || NO_RUNS;

    // State for Firestore PokéPuzzle won records
    const [firestoreWonPuzzles, setFirestoreWonPuzzles] = useState(() => new Set());
    const [hasLoadedPuzzles, setHasLoadedPuzzles] = useState(() => !db || !userId);

    // Ensure Firestore listeners are active for quiz stores if not already initiated
    useEffect(() => {
        if (db && userId) {
            useQuizRunsStore.getState().initFirestoreListeners?.();
            useCategoryGuesserStore.getState().initFirestoreListeners?.();
        }
    }, [userId]);

    // Real-time listener for user's past PokéPuzzles in Firestore
    useEffect(() => {
        if (!db || !userId) {
            setFirestoreWonPuzzles(new Set());
            setHasLoadedPuzzles(true);
            return;
        }

        setHasLoadedPuzzles(false);
        const colRef = collection(db, `artifacts/${appId}/users/${userId}/pokepuzzle`);
        const unsub = onSnapshot(
            colRef,
            (snap) => {
                const wonSet = new Set();
                snap.forEach((docSnap) => {
                    const data = docSnap.data();
                    if (data && data.gameStatus === 'WON') {
                        const norm = normalizePuzzleKey(docSnap.id);
                        if (norm) wonSet.add(norm);
                    }
                });
                setFirestoreWonPuzzles(wonSet);
                setHasLoadedPuzzles(true);
            },
            (err) => {
                console.error('Error fetching past PokéPuzzle wins from Firestore:', err);
                setHasLoadedPuzzles(true);
            }
        );

        return () => unsub();
    }, [userId]);

    useEffect(() => {
        if (!db || !userId) {
            setForumMessages(0);
            return undefined;
        }
        let cancelled = false;
        fetchForumMessageCount(userId).then((count) => {
            if (!cancelled) setForumMessages(count);
        });
        return () => { cancelled = true; };
    }, [userId]);

    // Aggregate all won PokéPuzzles (Firestore + LocalStorage deduplicated by puzzle day/id)
    const totalPokepuzzleWins = useMemo(() => {
        const localWon = getLocalWonPuzzleKeys();
        const combined = new Set([...firestoreWonPuzzles, ...localWon]);
        return Math.max(combined.size, extraStats.pokepuzzleWins || 0);
    }, [firestoreWonPuzzles, extraStats.pokepuzzleWins]);

    // Calculate Quiz completions across both Generation Quizzes and Category Quizzes
    const completedQuizzesCount = useMemo(() => {
        const genCompleted = genQuizRuns.filter(
            (r) => r.isComplete || (r.totalCount > 0 && r.bestFound >= r.totalCount)
        ).length;
        const catCompleted = catQuizRuns.filter(
            (r) => r.isComplete || (r.totalCount > 0 && r.bestFound >= r.totalCount)
        ).length;
        return genCompleted + catCompleted;
    }, [genQuizRuns, catQuizRuns]);

    const perfectQuizzesCount = useMemo(() => {
        const genPerfect = genQuizRuns.filter(
            (r) => (r.isComplete || (r.totalCount > 0 && r.bestFound >= r.totalCount)) && r.bestAccuracy === 100
        ).length;
        const catPerfect = catQuizRuns.filter(
            (r) => (r.isComplete || (r.totalCount > 0 && r.bestFound >= r.totalCount)) && r.bestAccuracy === 100
        ).length;
        return genPerfect + catPerfect;
    }, [genQuizRuns, catQuizRuns]);

    // Aggregate all trainer stats
    const baseStats = useMemo(() => ({
        pokepuzzleWins: totalPokepuzzleWins,
        completedQuizzesCount,
        perfectQuizzesCount,
        currentStreak: streak?.count || 0,
        bestStreak: Math.max(streak?.longest || 0, streak?.count || 0),
        activeDays: activeDays?.count || 0,
        teamsCount,
        favoritesCount,
        forumMessages,
        challenge,
        ...extraStats,
    }), [totalPokepuzzleWins, completedQuizzesCount, perfectQuizzesCount, streak, activeDays, teamsCount, favoritesCount, forumMessages, challenge, extraStats]);

    // The journeys, evaluated once here so the badges that reward them and the
    // views that list them read the same answer.
    const journeyFacts = useMemo(() => ({
        ...baseStats,
        marks: journeyMarks,
        greetingPokemonId,
        isAnonymous,
        selectedBadgeId,
        savedTeams: savedTeams || [],
        currentTeam,
        friendsCount,
        battlesCount,
        // The Traveler's chapter 2: one game's case complete (utils/badgeCase.js).
        badgeCaseFull: Object.values(badgeCase?.earned || {}).some((orders) => orders.length >= 8),
    }), [baseStats, journeyMarks, greetingPokemonId, isAnonymous, selectedBadgeId, savedTeams, currentTeam, friendsCount, battlesCount, badgeCase]);
    const journeys = useMemo(() => evaluateJourneys(journeyFacts), [journeyFacts]);
    // The persona journeys (2026-11-05): beside the levels, never in them.
    const personaJourneys = useMemo(() => evaluatePersonaJourneys(journeyFacts), [journeyFacts]);

    // Badges read both lists: a persona journey's badge is earned like a level's.
    // The community's badges read the marks (constants/badges.jsx markBadge).
    const stats = useMemo(() => ({ ...baseStats, journeys: [...journeys, ...personaJourneys], marks: journeyMarks }), [baseStats, journeys, personaJourneys, journeyMarks]);

    // Badges mapped with current progress and unlock status
    const badges = useMemo(() => {
        return BADGES_LIST.map((badge) => {
            const isUnlocked = badge.checkUnlocked(stats);
            const progress = badge.getProgress(stats);
            const isEquipped = selectedBadgeId === badge.id;
            return {
                ...badge,
                isUnlocked,
                progress,
                isEquipped,
            };
        });
    }, [stats, selectedBadgeId]);

    const equippedBadge = useMemo(() => {
        return selectedBadgeId ? getBadgeById(selectedBadgeId) : null;
    }, [selectedBadgeId]);

    const unlockedCount = useMemo(() => {
        return badges.filter((b) => b.isUnlocked).length;
    }, [badges]);

    // Hand the progress to the rewards record (useRewardsStore): it keeps the
    // highest XP ever seen and records what that unlocks, so the views that
    // only show the level, a frame or a title never need these listeners.
    // Recording, not celebrating — data arriving after boot looks exactly
    // like progress, and must not fire anything (the 2026-09-21 wound).
    const checkinCount = useAuthStore((s) => s.checkin?.count || 0);
    useEffect(() => {
        const badgeIds = badges.filter((b) => b.isUnlocked).map((b) => b.id);
        useRewardsStore.getState().syncProgress({
            xp: computeTrainerXp(stats, { badgeIds, journeyBadgeIds: JOURNEY_BADGE_IDS, checkinCount }),
            badgeIds,
            journeysDone: stats.journeys.filter((j) => j.isComplete).length,
            checkins: checkinCount,
        });
    }, [badges, stats, checkinCount]);

    const totalBadgesCount = BADGES_LIST.length;

    const equipBadge = useCallback((badgeId) => {
        const badge = getBadgeById(badgeId);
        if (!badge) return;
        // Verify that the badge is unlocked before equipping
        if (badge.checkUnlocked(stats)) {
            setSelectedBadgeId(badgeId);
        }
    }, [stats, setSelectedBadgeId]);

    const unequipBadge = useCallback(() => {
        setSelectedBadgeId(null);
    }, [setSelectedBadgeId]);

    const toggleEquip = useCallback((badgeId) => {
        if (selectedBadgeId === badgeId) {
            unequipBadge();
        } else {
            equipBadge(badgeId);
        }
    }, [selectedBadgeId, equipBadge, unequipBadge]);

    const unlockedBadgeIds = useMemo(() => new Set(badges.filter((b) => b.isUnlocked).map((b) => b.id)), [badges]);

    /**
     * Check if a newly completed action unlocked a badge that was never celebrated,
     * and triggers the celebration modal.
     *
     * Accepts either a custom stats object (legacy) or `{ customStats,
     * baselineUnlockedIds, allowedCategories }`. When `baselineUnlockedIds` is
     * given (snapshot taken before the action completed), badges the trainer
     * already owned before the action are silently recorded as celebrated so
     * they never re-trigger on a new device or future completion.
     */
    const checkBadgeCelebration = useCallback((arg = null) => {
        if (db && userId && !hasLoadedPuzzles) return;
        const isOptions = arg && typeof arg === 'object' && (
            'baselineUnlockedIds' in arg || 'allowedCategories' in arg || 'customStats' in arg
        );
        const currentStats = isOptions ? (arg.customStats || stats) : (arg || stats);
        const baselineUnlocked = isOptions ? arg.baselineUnlockedIds : null;
        const allowedCategories = isOptions ? arg.allowedCategories : null;

        const evaluated = BADGES_LIST.map((badge) => ({
            ...badge,
            isUnlocked: badge.checkUnlocked(currentStats),
        }));
        const celebrated = getCelebratedBadges();
        const { badge, unlockedIds } = pickBadgeToCelebrate(evaluated, {
            celebrated,
            baselineUnlocked,
            allowedCategories,
        });

        // Mark all currently unlocked badges as celebrated so already-owned
        // badges from other devices or prior activity never drip-feed later.
        if (unlockedIds.length > 0) {
            markBadgeCelebrated(unlockedIds);
        }
        if (badge) {
            setNewlyUnlockedBadge(badge);
        }
    }, [stats, setNewlyUnlockedBadge, userId, hasLoadedPuzzles]);

    /** Celebrate one badge now (a journey just finished), once ever. */
    const celebrateBadge = useCallback((badgeId) => { celebrateBadgeOnce(badgeId); }, []);

    return {
        stats,
        journeys,
        personaJourneys,
        badges,
        unlockedBadgeIds,
        hasLoadedPuzzles,
        equippedBadge,
        selectedBadgeId,
        unlockedCount,
        totalBadgesCount,
        equipBadge,
        unequipBadge,
        toggleEquip,
        checkBadgeCelebration,
        celebrateBadge,
    };
}

export default useTrainerBadges;
