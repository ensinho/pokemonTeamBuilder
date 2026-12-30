import { create } from 'zustand';
import { track } from '../services/analytics';
import { auth, db } from '../services/firebase';
import {
    signInAnonymously,
    onIdTokenChanged,
    signInWithCustomToken,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    EmailAuthProvider,
    linkWithCredential,
    signOut,
    reauthenticateWithCredential,
    updatePassword,
    sendPasswordResetEmail,
    deleteUser,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, runTransaction, setDoc } from 'firebase/firestore';
import { appId } from '../constants/firebase';
import { PATCH_NOTES_VERSION } from '../constants/theme';
import { useThemeStore } from './useThemeStore';
import { toast } from './useToastStore';
import { t } from '../utils/translate';
import { useLanguageStore } from './useLanguageStore';
import { migrateLocalProgress, listLocalSuffixesForUid, ppLocalKey, pickBestState } from '../utils/pokePuzzleMigration';
import { resolveAvatar } from '../utils/avatar';
import { promptSignIn, navigateTo } from '../utils/navigation';
import { deleteUserData } from '../services/accountDeletion';
import { disablePush } from '../services/pushNotifications';
import { applyCheckin, localDayKey as checkinDayKey, mergeCheckins, mergeStreaks, normalizeCheckin, normalizeStreak, settleCheckin } from '../utils/dailyCheckin';
import { useRewardsStore } from './useRewardsStore';
import { playMoment } from './useMomentStore';
import { isCrawler } from '../utils/crawler';
import { derivePersona, mergeTrainerProfiles, normalizeTrainerProfile } from '../utils/trainerProfile';
import { mergeBadgeCases, normalizeBadgeCase } from '../utils/badgeCase';
import { mergeTeamRankings, normalizeTeamRanking } from '../utils/teamSort';
import { CELEBRATED_BADGES_KEY, mergeCelebratedBadges, normalizeCelebratedBadges } from '../utils/celebratedBadges';
import { wipeBrowserUserStorage, LEFT_SESSION_KEY } from '../utils/sessionWipe';
import {
    registerSessionCleanup,
    runSessionCleanup,
    broadcastSessionEnd,
    subscribeSessionEnd,
} from '../utils/sessionRegistry';
import { useMascotStore } from './useMascotStore';
import { useRoundStore, setRoundToAccount } from './useRoundStore';
import { accountGamesRecord, applyAccountGames, setGamesToAccount } from '../hooks/useGamesToday';
import { costumeHat } from '../utils/mascot/assistant';
import { applyAccountEgg, readEggState, setEggToAccount } from '../utils/mascotEgg';
import { applyAccountMime, readMimeDayState, setMimeToAccount } from '../utils/dailyMime';
import { applyAccountFeedbackPulse, readFeedbackPulse, setFeedbackPulseToAccount } from '../utils/feedbackPulse';

// Re-exported so components can keep importing it from the store they already use.
export { resolveAvatar };

// Move PokePuzzle progress from an anonymous uid onto the just-authenticated
// account. localStorage is the reliable source (the game mirrors every save
// there); we also push the merged result into the account's Firestore so
// history/board reflect it immediately without needing another guess.
const migratePokePuzzleProgress = async (fromUid, toUid) => {
    if (!fromUid || !toUid || fromUid === toUid) return;

    // 1. localStorage merge (always available, even offline).
    const suffixes = listLocalSuffixesForUid(fromUid);
    migrateLocalProgress(fromUid, toUid);

    // 2. Best-effort Firestore sync of the merged states.
    if (!db) return;
    for (const suffix of suffixes) {
        if (suffix === 'daily:summary') continue;
        const merged = (() => {
            try { return JSON.parse(localStorage.getItem(ppLocalKey(toUid, suffix))); } catch { return null; }
        })();
        if (!merged) continue;

        // suffix -> firestore docId: 'ongoing' stays; 'daily:DATE' -> 'daily_DATE'
        const docId = suffix === 'ongoing' ? 'ongoing' : suffix.replace(/^daily:/, 'daily_');
        try {
            const ref = doc(db, `artifacts/pokemonTeamBuilder/users/${toUid}/pokepuzzle`, docId);
            // Merge against any existing account doc with the same keep-best rule.
            const snap = await getDoc(ref);
            const best = snap.exists() ? pickBestState(snap.data(), merged) : merged;
            await setDoc(ref, best);
        } catch (e) {
            console.error('PokePuzzle Firestore migration failed for', docId, e);
        }
    }
};

// --- Auth snapshot (stale-while-revalidate boot) -------------------------
// Firebase already persists the session locally, but the initial splash used
// to block until onAuthStateChanged + the Firestore preferences read both
// finished — several seconds on bad latency. This snapshot lets us render the
// app immediately with the last-known identity and reconcile against the real
// auth/Firestore state in the background. It is a UX cache only: isAdmin is
// NEVER trusted from here (it's re-derived from the real token), and no
// privileged data loads without Firestore rules authorizing it server-side.
const SNAPSHOT_KEY = 'ptb:authSnapshot';
const SNAPSHOT_SCHEMA = 1; // bump to invalidate all snapshots on a shape change
const SNAPSHOT_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

// A snapshot is only usable if it matches the current schema AND the current
// app version AND is within the TTL. The version check means a deploy that
// bumps PATCH_NOTES_VERSION transparently invalidates every cached snapshot
// (the version-bump cleanup in AppLayout also wipes the key outright).
const readAuthSnapshot = () => {
    if (typeof window === 'undefined') return null;
    try {
        const raw = localStorage.getItem(SNAPSHOT_KEY);
        if (!raw) return null;
        const snap = JSON.parse(raw);
        if (!snap || snap.schema !== SNAPSHOT_SCHEMA) return null;
        if (snap.appVersion !== PATCH_NOTES_VERSION) return null;
        if (!snap.ts || (Date.now() - snap.ts) > SNAPSHOT_TTL_MS) return null;
        if (typeof snap.uid !== 'string' || !snap.uid) return null;
        return snap;
    } catch (_) {
        return null;
    }
};

const writeAuthSnapshot = ({ uid, email, isAnonymous }) => {
    if (typeof window === 'undefined' || !uid) return;
    try {
        localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({
            schema: SNAPSHOT_SCHEMA,
            appVersion: PATCH_NOTES_VERSION,
            ts: Date.now(),
            uid,
            email: email || null,
            isAnonymous: !!isAnonymous,
        }));
    } catch (_) { /* ignore */ }
};

const clearAuthSnapshot = () => {
    if (typeof window === 'undefined') return;
    try { localStorage.removeItem(SNAPSHOT_KEY); } catch (_) { /* ignore */ }
};

// The streak: consecutive days checked in (utils/dailyCheckin.js — the
// check-in, or the daily PokéPuzzle, which checks in). `shields` cover one
// missed day each.
const getInitialStreak = () => {
    if (typeof window === 'undefined') return normalizeStreak(null);
    try {
        return normalizeStreak(JSON.parse(localStorage.getItem('trainerStreak') || 'null'));
    } catch (_) {
        return normalizeStreak(null);
    }
};

const writeStreak = (streak) => {
    try {
        localStorage.setItem('trainerStreak', JSON.stringify(streak));
    } catch (_) { /* ignore */ }
};

// The daily check-in's own counter (total check-ins, never reset): the
// seven-day reward cycle follows it.
const CHECKIN_KEY = 'ptb:checkin';

const getInitialCheckin = () => {
    if (typeof window === 'undefined') return normalizeCheckin(null);
    try {
        return normalizeCheckin(JSON.parse(localStorage.getItem(CHECKIN_KEY) || 'null'));
    } catch (_) {
        return normalizeCheckin(null);
    }
};

const writeCheckin = (checkin) => {
    try {
        localStorage.setItem(CHECKIN_KEY, JSON.stringify(checkin));
    } catch (_) { /* ignore */ }
};

// A check-in this device counted but the account has not confirmed yet:
// `base` is the state it was counted from, `day` the day it counts. Settled
// against the account's copy before anything is written (settleCheckin), so
// a stale device adds today to the account's streak instead of replacing it.
// Kept in storage so a page closed before the write still settles next boot.
const PENDING_CHECKIN_KEY = 'ptb:checkin-pending';

const readPendingCheckin = () => {
    if (typeof window === 'undefined') return null;
    try {
        const parsed = JSON.parse(localStorage.getItem(PENDING_CHECKIN_KEY) || 'null');
        return parsed && typeof parsed.day === 'string' && parsed.base ? parsed : null;
    } catch (_) {
        return null;
    }
};

const writePendingCheckin = (pending) => {
    try {
        if (pending) localStorage.setItem(PENDING_CHECKIN_KEY, JSON.stringify(pending));
        else localStorage.removeItem(PENDING_CHECKIN_KEY);
    } catch (_) { /* in memory it still settles this session */ }
};

const getInitialGreeting = () => {
    if (typeof window === 'undefined') return { id: null, isShiny: false };
    const saved = localStorage.getItem('greetingPokemon');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            if (Number.isInteger(parsed?.id)) {
                return { id: parsed.id, isShiny: Boolean(parsed.isShiny) };
            }
        } catch (_) { /* ignore */ }
        const legacyId = parseInt(saved, 10);
        if (Number.isInteger(legacyId)) {
            return { id: legacyId, isShiny: false };
        }
    }
    return { id: null, isShiny: false };
};

// Distinct days the app was opened, for the "days active" badges. Unlike the
// streak, a gap never resets it. `lastDay` is the user's LOCAL calendar day,
// so a late-night visit counts for the day the user is actually living.
const ACTIVE_DAYS_KEY = 'trainerActiveDays';

const localDayKey = (date = new Date()) => {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const getInitialActiveDays = () => {
    if (typeof window === 'undefined') return { count: 0, lastDay: null };
    try {
        const raw = localStorage.getItem(ACTIVE_DAYS_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            return {
                count: Number.isFinite(parsed?.count) ? parsed.count : 0,
                lastDay: typeof parsed?.lastDay === 'string' ? parsed.lastDay : null,
            };
        }
    } catch (_) { /* ignore */ }
    return { count: 0, lastDay: null };
};

const writeActiveDays = (activeDays) => {
    try {
        localStorage.setItem(ACTIVE_DAYS_KEY, JSON.stringify(activeDays));
    } catch (_) { /* ignore */ }
};

// Journey marks (utils/journeys.js): the things a trainer has done that no
// collection records — a page visited, a team exported, a quiz started. A map
// of `mark: true`, kept like activeDays: in localStorage for an instant first
// paint and in the preferences doc so it follows the account. Only `true`
// survives a read, so a hand-edited value can't smuggle anything else in.
const JOURNEY_MARKS_KEY = 'ptb:journeyMarks';

const cleanJourneyMarks = (raw) => Object.fromEntries(
    Object.entries(raw && typeof raw === 'object' ? raw : {})
        .filter(([key, value]) => value === true && key.length <= 40)
);

const getInitialJourneyMarks = () => {
    if (typeof window === 'undefined') return {};
    try {
        return cleanJourneyMarks(JSON.parse(localStorage.getItem(JOURNEY_MARKS_KEY) || '{}'));
    } catch (_) {
        return {};
    }
};

const writeJourneyMarks = (marks) => {
    try {
        localStorage.setItem(JOURNEY_MARKS_KEY, JSON.stringify(marks));
    } catch (_) { /* a convenience: the account copy still has them */ }
};

// The Badge Case (utils/badgeCase.js): gym badges the trainer won in the
// game they are playing — the Traveler's Home. Stored like the profile: the
// copy touched last wins, whole.
const BADGE_CASE_KEY = 'ptb:badgeCase';

const getInitialBadgeCase = () => {
    if (typeof window === 'undefined') return normalizeBadgeCase(null);
    try {
        return normalizeBadgeCase(JSON.parse(localStorage.getItem(BADGE_CASE_KEY) || 'null'));
    } catch (_) {
        return normalizeBadgeCase(null);
    }
};

const writeBadgeCase = (badgeCase) => {
    try { localStorage.setItem(BADGE_CASE_KEY, JSON.stringify(badgeCase)); } catch (_) { /* ignore */ }
};

// The trainer's own order of their saved teams (utils/teamSort.js), stored
// like the Badge Case: the copy touched last wins, whole.
const TEAM_RANKING_KEY = 'ptb:teamRanking';

const getInitialTeamRanking = () => {
    if (typeof window === 'undefined') return normalizeTeamRanking(null);
    try {
        return normalizeTeamRanking(JSON.parse(localStorage.getItem(TEAM_RANKING_KEY) || 'null'));
    } catch (_) {
        return normalizeTeamRanking(null);
    }
};

const writeTeamRanking = (ranking) => {
    try { localStorage.setItem(TEAM_RANKING_KEY, JSON.stringify(ranking)); } catch (_) { /* ignore */ }
};

// Celebrated Trainer Badges (utils/celebratedBadges.js): union across devices
// so a badge already shown or owned never pops up again on another browser or
// after signing back in.
const getInitialCelebratedBadges = () => {
    if (typeof window === 'undefined') return [];
    try {
        return normalizeCelebratedBadges(JSON.parse(localStorage.getItem(CELEBRATED_BADGES_KEY) || '[]'));
    } catch (_) {
        return [];
    }
};

const writeCelebratedBadges = (ids) => {
    try { localStorage.setItem(CELEBRATED_BADGES_KEY, JSON.stringify(ids)); } catch (_) { /* ignore */ }
};

// The trainer profile (utils/trainerProfile.js): what the onboarding learned
// the trainer came for. Same shape of storage as the marks — localStorage for
// the first paint, the preferences doc to follow the account — but merged as
// "the copy touched last wins", because answers are a set, not a union.
const TRAINER_PROFILE_KEY = 'ptb:trainerProfile';

const getInitialTrainerProfile = () => {
    if (typeof window === 'undefined') return normalizeTrainerProfile(null);
    try {
        return normalizeTrainerProfile(JSON.parse(localStorage.getItem(TRAINER_PROFILE_KEY) || 'null'));
    } catch (_) {
        return normalizeTrainerProfile(null);
    }
};

const writeTrainerProfile = (profile) => {
    try {
        localStorage.setItem(TRAINER_PROFILE_KEY, JSON.stringify(profile));
    } catch (_) { /* the account copy still has it */ }
};

export const useAuthStore = create((set, get) => {
    let authUnsubscribe = null;
    let authMetaUnsubscribe = null;
    let unregisterAuthMetaCleanup = null;
    let detachCrossTabListener = null;
    let lastForcedRoleVersion = null;
    let activeHydratedUid = null;
    let activeHydratedAnon = null;
    let syncNudgeTimer = null;
    let detachActiveDayListener = null;
    let profileHydratedFromFirestore = false;
    // True from the moment an account starts leaving until the page reloads.
    // Firebase reports "no user" as soon as signOut/deleteUser lands; without
    // this the null branch below would sign a guest in on top of the old
    // trainer's in-memory state, and the preferences sync would copy that
    // state (name, streak, check-ins…) into the guest's account.
    let leavingSession = false;
    let pendingCheckin = readPendingCheckin();
    // Set when the profile read failed: retries it when the app is back.
    let detachHydrationRetry = null;

    // Read once at store creation. If present, the app boots as "ready" with
    // the last-known identity instead of waiting on the network round-trips;
    // onAuthStateChanged then reconciles the real state in the background.
    const bootSnapshot = readAuthSnapshot();

    // The sync nudge used to be a modal on a 30 s timer: it interrupted every
    // guest mid-task, whatever they were doing, before they had anything worth
    // syncing. It now rides on the first team save (nudgeSyncAfterSave), as a
    // toast — the moment losing the account starts to cost something
    // (2026-10-06). This only clears a timer a previous build may have set.
    const detachAuthMetaListener = () => {
        if (unregisterAuthMetaCleanup) {
            unregisterAuthMetaCleanup();
            unregisterAuthMetaCleanup = null;
        }
        if (authMetaUnsubscribe) {
            try { authMetaUnsubscribe(); } catch (_) { /* ignore */ }
            authMetaUnsubscribe = null;
        }
        lastForcedRoleVersion = null;
    };

    const syncClaimsFromUser = async (user, { forceRefresh = false } = {}) => {
        if (!user || user.isAnonymous) {
            set({ isAdmin: false, specialBadge: null, claimsVersion: null });
            return { isAdmin: false, specialBadge: null, claimsVersion: null };
        }
        try {
            const tokenResult = await user.getIdTokenResult(forceRefresh);
            // Guard against stale async completion after account switch or sign-out.
            if (leavingSession || auth.currentUser?.uid !== user.uid) {
                return { isAdmin: false, specialBadge: null, claimsVersion: null };
            }
            const claims = tokenResult?.claims || {};
            const isAdminUser = Boolean(claims.admin === true && claims.email_verified === true);
            const specialBadge = isAdminUser
                ? 'admin'
                : (claims.devFriend === true ? 'dev_friend' : null);
            const claimsVersion = typeof claims.roleVersion === 'number' ? claims.roleVersion : null;
            set({ isAdmin: isAdminUser, specialBadge, claimsVersion });
            return { isAdmin: isAdminUser, specialBadge, claimsVersion };
        } catch (_) {
            set({ isAdmin: false, specialBadge: null, claimsVersion: null });
            return { isAdmin: false, specialBadge: null, claimsVersion: null };
        }
    };

    const attachAuthMetaListener = (user) => {
        detachAuthMetaListener();
        if (!user || user.isAnonymous) return;

        const metaRef = doc(db, `artifacts/${appId}/authMeta`, user.uid);
        authMetaUnsubscribe = onSnapshot(
            metaRef,
            (snap) => {
                if (leavingSession || auth.currentUser?.uid !== user.uid) return;
                if (!snap.exists()) return;
                const remoteVersion = snap.data()?.roleVersion;
                if (typeof remoteVersion !== 'number') return;
                const currentVersion = get().claimsVersion;
                if (remoteVersion !== currentVersion && lastForcedRoleVersion !== remoteVersion) {
                    lastForcedRoleVersion = remoteVersion;
                    void syncClaimsFromUser(user, { forceRefresh: true });
                }
            },
            () => {
                // Permission denied or offline: fail closed if token was revoked;
                // normal offline reads keep current verified claims until reconnect.
            },
        );
        unregisterAuthMetaCleanup = registerSessionCleanup(detachAuthMetaListener);
    };

    const startSyncNudgeTimer = () => {
        if (syncNudgeTimer) clearTimeout(syncNudgeTimer);
        syncNudgeTimer = null;
    };

    // Read the account's preferences doc and merge it into this device's
    // state. True once the read answered (the doc may not exist yet); false
    // when it failed — then nothing may be written back, or this device's
    // copy (a streak from last week) would overwrite the account's.
    const hydrateFromAccount = async (user) => {
        if (get().userId !== user.uid) return false;
        const prefRef = doc(db, `artifacts/${appId}/users/${user.uid}/profile`, 'preferences');
        const snap = await getDoc(prefRef);
        if (!snap.exists()) return true;
        const data = snap.data();

        // 1. Theme sync
        if (data.theme) {
            useThemeStore.getState().changeTheme(data.theme);
        }

        // 1.1 Language sync
        if (data.language) {
            useLanguageStore.getState().setLanguage(data.language);
        }

        // 1.2 Interface scale. Only applied when the profile
        // actually carries one, so signing in on a device the
        // user already tuned doesn't silently reset it.
        if (data.uiScale !== undefined && data.uiScale !== null) {
            useThemeStore.getState().setUiScale(data.uiScale);
        }

        // 1.3 Tera Type visibility — same rule.
        if (typeof data.showTeraType === 'boolean') {
            useThemeStore.getState().setShowTeraType(data.showTeraType);
        }

        // 1.4 Global search shortcut — same rule.
        if (typeof data.searchShortcut === 'string') {
            useThemeStore.getState().setSearchShortcut(data.searchShortcut);
        }

        // 2. Display Name
        if (typeof data.displayName === 'string') {
            set({ displayName: data.displayName });
        }

        // 2.1 Trainer sprite + which avatar the user picked
        if (typeof data.trainerSprite === 'string' || data.trainerSprite === null) {
            set({ trainerSprite: data.trainerSprite || null });
        }
        if (data.avatarPreference === 'trainer' || data.avatarPreference === 'pokemon') {
            set({ avatarPreference: data.avatarPreference });
        }

        // 2.2 Selected Badge
        if (typeof data.selectedBadgeId === 'string' || data.selectedBadgeId === null) {
            const bId = data.selectedBadgeId || null;
            set({ selectedBadgeId: bId });
            try {
                if (bId) localStorage.setItem('selectedBadgeId', bId);
                else localStorage.removeItem('selectedBadgeId');
            } catch (_) { /* ignore */ }
        }

        // 3. Greeting Pokemon
        let nextGreeting = { id: null, isShiny: false };
        if (Number.isInteger(data.greetingPokemon?.id)) {
            nextGreeting = {
                id: data.greetingPokemon.id,
                isShiny: Boolean(data.greetingPokemon.isShiny),
            };
        } else if (Number.isInteger(data.greetingPokemonId)) {
            nextGreeting = {
                id: data.greetingPokemonId,
                isShiny: Boolean(data.greetingPokemonIsShiny),
            };
        }
        if (nextGreeting.id) {
            set({
                greetingPokemonId: nextGreeting.id,
                greetingPokemonIsShiny: nextGreeting.isShiny,
            });
            try {
                localStorage.setItem('greetingPokemon', JSON.stringify(nextGreeting));
            } catch (_) { /* ignore */ }
        }

        // 4. Wallpaper
        if (data.homeWallpaperId) {
            useThemeStore.getState().setHomeWallpaperPreference(data.homeWallpaperId);
        }

        // 5. Streak merging. The streak counts consecutive
        // check-ins (checkIn — the daily PokéPuzzle checks in
        // too), never a bare app open. The copy that saw the
        // later day is the live one.
        // 5.0 Check-ins only grow: the larger count, the
        // later day. A check-in made before this read (the
        // card renders from the boot snapshot) was counted
        // from this device's copy — settle it on the
        // account's instead (2026-11-08).
        const settled = pendingCheckin
            ? settleCheckin(pendingCheckin, data)
            : { checkin: mergeCheckins(get().checkin, data.checkin), streak: mergeStreaks(get().streak, data.streak) };
        const mergedStreak = settled.streak;
        writeStreak(mergedStreak);
        writeCheckin(settled.checkin);
        set({ streak: mergedStreak, checkin: settled.checkin });

        // 5.1 Days active: the larger count wins, and it is
        // never below the longest streak — every streak day
        // was a day active, so a veteran doesn't start at 0.
        const localDays = get().activeDays || getInitialActiveDays();
        const remoteDays = data.activeDays && typeof data.activeDays === 'object' ? data.activeDays : {};
        const remoteLastDay = typeof remoteDays.lastDay === 'string' ? remoteDays.lastDay : null;
        const mergedDays = {
            count: Math.max(localDays.count || 0, remoteDays.count || 0, mergedStreak.longest || 0),
            lastDay: [localDays.lastDay, remoteLastDay].filter(Boolean).sort().pop() || null,
        };
        writeActiveDays(mergedDays);
        set({ activeDays: mergedDays });

        // 5.2 Journey marks: a mark is never taken back, so
        // the union of both copies is the truth.
        const mergedMarks = { ...cleanJourneyMarks(data.journeyMarks), ...get().journeyMarks };
        writeJourneyMarks(mergedMarks);
        set({ journeyMarks: mergedMarks });

        // 5.25 Trainer profile: the copy touched last wins.
        const mergedProfile = mergeTrainerProfiles(get().trainerProfile, data.trainerProfile);
        writeTrainerProfile(mergedProfile);
        set({ trainerProfile: mergedProfile });

        // 5.26 Badge Case: the copy touched last wins.
        const mergedCase = mergeBadgeCases(get().badgeCase, data.badgeCase);
        writeBadgeCase(mergedCase);
        set({ badgeCase: mergedCase });

        // 5.265 The ranking of saved teams: the copy touched last wins.
        const mergedRanking = mergeTeamRankings(get().teamRanking, data.teamRanking);
        writeTeamRanking(mergedRanking);
        set({ teamRanking: mergedRanking });

        // 5.27 The day's games (hooks/useGamesToday): played
        // today in any browser of the account is played here.
        applyAccountGames(data.gamesToday);

        // 5.28 Celebrated badges: union across devices so already-owned badges
        // never re-trigger BadgeUnlockModal after a PokéPuzzle or Quiz.
        const mergedCelebrated = mergeCelebratedBadges(get().celebratedBadges, data.celebratedBadges);
        writeCelebratedBadges(mergedCelebrated);
        set({ celebratedBadges: mergedCelebrated });

        // 5.29 Phase 3 ("Fantasminha de plantão"): round fullDays, surprise egg,
        // daily mime progress, and mascot costume/tone prefs persist in the account.
        if (data.mascotRound) useRoundStore.getState().hydrate(data.mascotRound);
        if (data.mascotEgg) applyAccountEgg(data.mascotEgg);
        if (data.dailyMime) applyAccountMime(data.dailyMime, localDayKey());
        if (data.mascotPrefs) useMascotStore.getState().hydrate(data.mascotPrefs);
        if (data.feedbackPulse) applyAccountFeedbackPulse(data.feedbackPulse);

        // 5.3 Rewards (useRewardsStore): XP never drops,
        // unlocks are a union, the account's equip wins.
        useRewardsStore.getState().hydrate(data.rewards);
        return true;
    };

    // After a successful read: push this device's merged state back, then the
    // public directory entry (not awaited — boot must not wait on it).
    const afterAccountRead = async () => {
        const settling = pendingCheckin;
        const status = await get().syncPreferencesToFirestore();
        if (status === 'saved' && settling && pendingCheckin === settling) {
            pendingCheckin = null;
            writePendingCheckin(null);
        }
        get().syncPublicProfile();
    };

    // The read failed (offline, a flaky network): try again when the app is
    // back in view or online, instead of writing a stale copy over the account.
    const retryHydrationLater = (user) => {
        if (detachHydrationRetry || typeof window === 'undefined') return;
        let running = false;
        const retry = async () => {
            if (running || (typeof document !== 'undefined' && document.visibilityState !== 'visible')) return;
            if (get().userId !== user.uid || leavingSession) { detach(); return; }
            running = true;
            let ok = false;
            try { ok = await hydrateFromAccount(user); } catch (_) { ok = false; }
            running = false;
            if (!ok || get().userId !== user.uid) return;
            detach();
            profileHydratedFromFirestore = true;
            await afterAccountRead();
        };
        const detach = () => {
            window.removeEventListener('online', retry);
            document.removeEventListener('visibilitychange', retry);
            detachHydrationRetry = null;
        };
        window.addEventListener('online', retry);
        document.addEventListener('visibilitychange', retry);
        detachHydrationRetry = detach;
    };

    return {
        userId: bootSnapshot?.uid ?? null,
        userEmail: bootSnapshot?.email ?? null,
        isAnonymous: bootSnapshot ? bootSnapshot.isAnonymous : true,
        // Optimistically ready when we trust a fresh snapshot — this is what
        // dismisses the splash without waiting for auth/Firestore.
        isAuthReady: bootSnapshot ? true : false,
        // Unlike isAuthReady, NEVER seeded from the snapshot: true only once
        // onAuthStateChanged has actually answered. The mobile splash waits on
        // this so the app can't paint with the cached identity and then
        // re-render into the reconciled one.
        isAuthReconciled: false,
        // True once Firebase has answered "no saved session": a first visit.
        // There is no identity to get wrong, so the splash need not wait for
        // the anonymous sign-up + Firestore round-trips (~3 s on 4G, measured
        // 2026-10-06) — the app paints the signed-out defaults while they run.
        // Splash-only: anything that reads Firestore still waits on
        // isAuthReady, which this does not touch.
        isNewVisitor: false,
        // Never seeded from cache — a privileged flag must come from the signed
        // Firebase ID token's Custom Claims (`admin === true && email_verified === true`).
        isAdmin: false,
        specialBadge: null,
        claimsVersion: null,
        displayName: '',
        // Showdown trainer-sprite id available as an avatar (see
        // src/hooks/useTrainerSprites.js).
        trainerSprite: null,
        // Which of the two the user wants as their main avatar: 'pokemon' (the
        // partner Pokémon, the historical default) or 'trainer'.
        avatarPreference: 'pokemon',
        greetingPokemonId: getInitialGreeting().id,
        greetingPokemonIsShiny: getInitialGreeting().isShiny,
        streak: getInitialStreak(),
        activeDays: getInitialActiveDays(),
        checkin: getInitialCheckin(),
        journeyMarks: getInitialJourneyMarks(),
        trainerProfile: getInitialTrainerProfile(),
        badgeCase: getInitialBadgeCase(),
        teamRanking: getInitialTeamRanking(),
        celebratedBadges: getInitialCelebratedBadges(),
        selectedBadgeId: typeof window !== 'undefined' ? localStorage.getItem('selectedBadgeId') || null : null,
        newlyUnlockedBadge: null,
        showSyncPrompt: false,
        // Bumped after PokePuzzle progress is migrated onto a freshly
        // authenticated account, so PokePuzzleView reloads from the new
        // namespace (its load already ran against the empty one).
        pokePuzzleMigrationTick: 0,

        initAuth: () => {
            if (authUnsubscribe) return;

            // The page before this one was an account leaving (leaveSession):
            // say so now, since its own toast died with the reload.
            try {
                const left = sessionStorage.getItem(LEFT_SESSION_KEY);
                if (left) {
                    sessionStorage.removeItem(LEFT_SESSION_KEY);
                    setTimeout(() => toast.info(t(left === 'deleted' ? 'toast.accountDeleted' : 'toast.signedOut')), 0);
                }
            } catch (_) { /* storage blocked: no hand-off, no toast */ }

            if (!detachCrossTabListener) {
                detachCrossTabListener = subscribeSessionEnd(({ kind }) => {
                    if (leavingSession) return;
                    leavingSession = true;
                    clearAuthSnapshot();
                    set({ isAdmin: false, specialBadge: null, claimsVersion: null, userId: null, userEmail: null });
                    runSessionCleanup();
                    navigateTo('/');
                    try { sessionStorage.setItem(LEFT_SESSION_KEY, kind); } catch (_) { /* ignore */ }
                    window.location.reload();
                });
            }

            authUnsubscribe = onIdTokenChanged(auth, async (user) => {
                if (user) {
                    const isSameIdentity = activeHydratedUid === user.uid
                        && activeHydratedAnon === Boolean(user.isAnonymous);

                    const { isAdmin: isAdminUser, specialBadge, claimsVersion } = await syncClaimsFromUser(user, { forceRefresh: false });
                    if (leavingSession || auth.currentUser?.uid !== user.uid) return;

                    set({
                        userId: user.uid,
                        isAnonymous: !!user.isAnonymous,
                        userEmail: user.email || null,
                        isAdmin: isAdminUser,
                        specialBadge,
                        claimsVersion,
                    });

                    // Token refresh for the same signed-in identity only needs
                    // claims reconciliation — skip redundant Firestore profile hydration.
                    if (isSameIdentity && get().isAuthReconciled) {
                        return;
                    }

                    activeHydratedUid = user.uid;
                    activeHydratedAnon = Boolean(user.isAnonymous);
                    profileHydratedFromFirestore = false;

                    // Real-time cross-device claim sync for authenticated accounts.
                    attachAuthMetaListener(user);

                    // Start sync nudge if anonymous
                    if (user.isAnonymous) {
                        startSyncNudgeTimer();
                    } else {
                        set({ showSyncPrompt: false });
                    }

                    // Hydrate preferences from Firestore
                    let readOk = false;
                    try {
                        readOk = await hydrateFromAccount(user);
                    } catch (e) {
                        readOk = false;
                    } finally {
                        profileHydratedFromFirestore = readOk;

                        // Count today, then keep counting while the app stays
                        // open across midnight (an installed PWA rarely reloads).
                        get().bumpActiveDay();
                        if (!detachActiveDayListener && typeof document !== 'undefined') {
                            const onVisible = () => {
                                if (document.visibilityState === 'visible') {
                                    get().bumpActiveDay();
                                    if (auth.currentUser && !auth.currentUser.isAnonymous) {
                                        void syncClaimsFromUser(auth.currentUser, { forceRefresh: false });
                                    }
                                }
                            };
                            document.addEventListener('visibilitychange', onVisible);
                            detachActiveDayListener = () => document.removeEventListener('visibilitychange', onVisible);
                        }

                        // Push the merged state back (and the public
                        // directory entry) — only after a read that answered.
                        if (readOk) await afterAccountRead();
                        else retryHydrationLater(user);

                        // Set isAuthReady: true now that hydration is complete!
                        set({ isAuthReady: true, isAuthReconciled: true });

                        // Refresh the boot snapshot with the reconciled identity
                        // so the next cold start can skip the network wait.
                        writeAuthSnapshot({
                            uid: user.uid,
                            email: user.email,
                            isAnonymous: user.isAnonymous,
                        });
                    }
                } else {
                    detachAuthMetaListener();
                    activeHydratedUid = null;
                    activeHydratedAnon = null;
                    set({ isAdmin: false, specialBadge: null, claimsVersion: null });
                    // An account is leaving: the reload in leaveSession starts
                    // the guest from a clean page instead.
                    if (leavingSession) return;
                    // Sign in anonymously if no user. Before the first sign-in
                    // of this browser there is nothing to hydrate, so let the
                    // shell paint now (see isNewVisitor).
                    if (!get().userId) set({ isNewVisitor: true });
                    // A crawler renders the page but is nobody: no account for
                    // it (each Googlebot render used to leave one behind). The
                    // app reads public data without one.
                    if (isCrawler()) {
                        set({ isAuthReady: true, isAuthReconciled: true });
                        return;
                    }
                    try {
                        const token = typeof window.__initial_auth_token !== 'undefined' ? window.__initial_auth_token : null;
                        if (token) {
                            await signInWithCustomToken(auth, token);
                        } else {
                            await signInAnonymously(auth);
                        }
                    } catch (error) {
                        toast.error(t('toast.authFailed'), {
                            description: t('toast.authFailedDesc'),
                            actions: [{ label: t('toast.retry'), onClick: () => window.location.reload() }],
                        });
                        // Sign-in failed outright: there is nothing left to
                        // reconcile, so release the splash rather than holding
                        // it until the ceiling.
                        set({ isAuthReady: true, isAuthReconciled: true });
                    }
                }
            });
        },

        cleanupAuth: () => {
            if (authUnsubscribe) {
                authUnsubscribe();
                authUnsubscribe = null;
            }
            if (syncNudgeTimer) {
                clearTimeout(syncNudgeTimer);
                syncNudgeTimer = null;
            }
            if (detachActiveDayListener) {
                detachActiveDayListener();
                detachActiveDayListener = null;
            }
            if (detachHydrationRetry) detachHydrationRetry();
        },

        // 'saved' | 'skipped' (no account yet, or the profile has not been read
        // back — writing then would race hydration) | 'failed'. Most callers
        // fire and forget; a change the user typed (the display name) checks it.
        savePreferences: async (updates) => {
            const { userId } = get();
            if (!userId || !profileHydratedFromFirestore) return 'skipped';

            try {
                const prefRef = doc(db, `artifacts/${appId}/users/${userId}/profile`, 'preferences');
                await setDoc(prefRef, {
                    ...updates,
                    updatedAt: Date.now()
                }, { merge: true });
                return 'saved';
            } catch (e) {
                return 'failed';
            }
        },

        syncPreferencesToFirestore: async () => {
            const { userId, displayName, trainerSprite, avatarPreference, greetingPokemonId, greetingPokemonIsShiny, streak, activeDays, checkin, journeyMarks, trainerProfile, badgeCase, teamRanking, celebratedBadges, selectedBadgeId, userEmail, isAnonymous } = get();
            if (!userId) return;

            const homeWallpaperId = useThemeStore.getState().homeWallpaperId;
            const theme = useThemeStore.getState().theme;
            const uiScale = useThemeStore.getState().uiScale;
            const showTeraType = useThemeStore.getState().showTeraType;
            const searchShortcut = useThemeStore.getState().searchShortcut;
            const language = useLanguageStore.getState().language;

            const updates = {
                theme,
                uiScale,
                showTeraType,
                searchShortcut,
                language,
                displayName,
                trainerSprite: trainerSprite || null,
                avatarPreference: avatarPreference || 'pokemon',
                greetingPokemonId,
                greetingPokemon: greetingPokemonId ? { id: greetingPokemonId, isShiny: greetingPokemonIsShiny } : null,
                greetingPokemonIsShiny,
                homeWallpaperId: homeWallpaperId || null,
                streak,
                activeDays,
                checkin,
                journeyMarks,
                trainerProfile,
                badgeCase,
                teamRanking,
                celebratedBadges,
                rewards: useRewardsStore.getState().snapshot(),
                gamesToday: accountGamesRecord(),
                mascotRound: useRoundStore.getState().round,
                mascotEgg: readEggState(),
                dailyMime: readMimeDayState(localDayKey()),
                mascotPrefs: useMascotStore.getState().prefs,
                feedbackPulse: readFeedbackPulse(),
                selectedBadgeId: selectedBadgeId || null,
                email: userEmail || null,
                isAnonymous,
                updatedAt: Date.now()
            };

            return get().savePreferences(updates);
        },

        // Record a journey mark (utils/journeys.js JOURNEY_MARKS). Idempotent:
        // a mark already set costs nothing, so callers need not check first.
        markJourney: (mark) => {
            const current = get().journeyMarks || {};
            if (!mark || current[mark]) return;
            const next = { ...current, [mark]: true };
            writeJourneyMarks(next);
            set({ journeyMarks: next });
            get().savePreferences({ journeyMarks: next });
        },

        // Record the onboarding's answers (or that it was turned down — pass
        // `{ skippedAt }`). Normalised, stamped, and saved to both copies.
        setTrainerProfile: (answers) => {
            const next = normalizeTrainerProfile(answers);
            writeTrainerProfile(next);
            set({ trainerProfile: next });
            get().savePreferences({ trainerProfile: next });
            get().syncPublicProfile();
            return next;
        },

        /** The Badge Case: a new value (utils/badgeCase.js toggleBadge / chooseGame), saved to both copies. */
        setBadgeCase: (next) => {
            const clean = normalizeBadgeCase(next);
            writeBadgeCase(clean);
            set({ badgeCase: clean });
            get().savePreferences({ badgeCase: clean });
        },

        /** The order of the saved teams (utils/teamSort.js moveInRanking), saved to both copies. */
        setTeamRanking: (next) => {
            const clean = normalizeTeamRanking(next);
            writeTeamRanking(clean);
            set({ teamRanking: clean });
            get().savePreferences({ teamRanking: clean });
        },

        /** Record badge ids that have already been celebrated (or owned prior) across devices. */
        markCelebratedBadges: (ids) => {
            const current = get().celebratedBadges || [];
            const next = mergeCelebratedBadges(current, ids);
            if (next.length === current.length) return;
            writeCelebratedBadges(next);
            set({ celebratedBadges: next });
            get().savePreferences({ celebratedBadges: next });
        },

        // Count today as a day active. Idempotent per local day.
        bumpActiveDay: () => {
            const current = get().activeDays || getInitialActiveDays();
            const today = localDayKey();
            if (current.lastDay === today) return;
            const next = { count: (current.count || 0) + 1, lastDay: today };
            writeActiveDays(next);
            set({ activeDays: next });
            get().savePreferences({ activeDays: next });
        },

        /**
         * The daily check-in (utils/dailyCheckin.js): one per local day. Pays
         * the cycle's XP into useRewardsStore and advances the streak, spending
         * a shield on a single missed day. Returns what happened, for the card
         * to show — null when today was already counted. Optimistic: the state
         * changes in this frame and the account copy is settled behind it
         * (commitCheckin) — never written straight from this device's copy,
         * which may be days behind the account's (2026-11-08).
         */
        checkIn: () => {
            const base = { checkin: get().checkin, streak: get().streak };
            const day = checkinDayKey();
            const next = applyCheckin(base, day);
            if (!next) return null;
            pendingCheckin = { base, day };
            writePendingCheckin(pendingCheckin);
            writeCheckin(next.checkin);
            writeStreak(next.streak);
            set({ checkin: next.checkin, streak: next.streak });
            get().bumpActiveDay();
            track('checkin', { streak: next.streak?.count || 0 });
            const reward = useRewardsStore.getState().addXp(next.result.xp, { checkins: next.checkin.count });
            get().commitCheckin();
            // The trainer's own check-in crossed a level: the evolution screen
            // (components/moments/LevelUpScene.jsx). Data that arrives never does.
            if (reward && reward.level > reward.levelBefore) {
                playMoment('levelUp', { level: reward.level, levelBefore: reward.levelBefore, gained: next.result.xp, earned: reward.earned || [] });
            }
            return { ...next.result, ...reward };
        },

        /**
         * Write a pending check-in to the account: in one transaction, read the
         * account's copy, settle the check-in on it (utils/dailyCheckin.js
         * settleCheckin) and write the result. Before the profile has been
         * read, hydration settles it instead; a failure leaves it pending for
         * the next boot.
         */
        commitCheckin: async () => {
            const { userId } = get();
            const pending = pendingCheckin;
            if (!pending || !userId || !profileHydratedFromFirestore) return;
            try {
                const prefRef = doc(db, `artifacts/${appId}/users/${userId}/profile`, 'preferences');
                const settled = await runTransaction(db, async (tx) => {
                    const snap = await tx.get(prefRef);
                    const result = settleCheckin(pending, snap.exists() ? snap.data() : {});
                    tx.set(prefRef, { checkin: result.checkin, streak: result.streak, updatedAt: Date.now() }, { merge: true });
                    return result;
                });
                if (get().userId !== userId || pendingCheckin !== pending) return;
                pendingCheckin = null;
                writePendingCheckin(null);
                writeCheckin(settled.checkin);
                writeStreak(settled.streak);
                set({ checkin: settled.checkin, streak: settled.streak });
            } catch (_) {
                return;
            }
            // Others see the streak on the trainer card: one write a day.
            get().syncPublicProfile();
        },

        // A daily PokéPuzzle was played today: that counts as today's
        // check-in, so a puzzle player's streak carries on exactly as before.
        bumpPokePuzzleStreak: () => {
            get().checkIn();
        },


        // The name other trainers see. Mirrors the fallback chain the forum has
        // always used, so a user without an explicit display name still shows up
        // as something recognisable instead of a raw uid.
        trainerDisplayName: () => {
            const { displayName, userEmail } = get();
            return displayName || (userEmail ? userEmail.split('@')[0] : '') || 'Trainer';
        },

        // This trainer's resolved avatar — see `resolveAvatar` above.
        publicAvatar: () => resolveAvatar(get()),

        /**
         * Mirror the public-facing slice of the profile into
         * `artifacts/{appId}/publicProfiles/{uid}` — the directory other trainers
         * search to add friends.
         *
         * Best-effort and never awaited by the boot path: a failure here must not
         * block sign-in. Anonymous accounts are skipped on purpose (the rules
         * reject them too) so the directory doesn't fill with throwaway ghosts.
         *
         * Uses `merge: true` deliberately: `battleRecord` is owned by the battle
         * resolver, and the rules only accept a write that leaves it untouched.
         */
        syncPublicProfile: async () => {
            const { userId, isAnonymous, selectedBadgeId } = get();
            if (!db || !userId || isAnonymous || !profileHydratedFromFirestore) return;

            const name = get().trainerDisplayName();
            const avatar = get().publicAvatar();
            const rewards = useRewardsStore.getState();
            const profileRef = doc(db, `artifacts/${appId}/publicProfiles`, userId);
            const base = {
                displayName: name,
                displayNameLower: name.toLowerCase(),
                // Resolved avatar: the directory shows what the user chose,
                // and never needs to know the preference itself.
                avatarPokemonId: avatar.pokemonId,
                avatarIsShiny: avatar.isShiny,
                trainerSprite: avatar.trainerSprite,
                selectedBadgeId: selectedBadgeId || null,
                updatedAt: new Date().toISOString(),
            };
            // What the profile card shows of the rewards (2026-10-17).
            const withRewards = {
                ...base,
                frameId: rewards.equipped.frame || null,
                titleId: rewards.equipped.title || null,
                trainerLevel: rewards.level || 1,
            };
            // The trainer card (2026-11-05): the streak as stored (the reader
            // judges whether it is still alive), the onboarding's persona and
            // the month the account was made.
            const { streak, trainerProfile } = get();
            const created = auth?.currentUser?.metadata?.creationTime;
            const createdAt = created ? new Date(created) : null;
            const withCard = {
                ...withRewards,
                streak: { count: streak?.count || 0, lastVisit: streak?.lastVisit || null, shields: streak?.shields || 0 },
                persona: derivePersona(trainerProfile)?.id || null,
                memberSince: createdAt && !Number.isNaN(createdAt.getTime()) ? createdAt.toISOString().slice(0, 7) : null,
            };
            // The meadow (2026-11-17): the ghost friends see — the tone and the
            // costume as they resolve here (a persona's), or none when the
            // trainer keeps them to themselves (Profile → Mascote).
            const withMascot = { ...withCard, mascot: publicMascot(useMascotStore.getState().prefs, trainerProfile) };
            try {
                // Rules from before a field (`hasOnly`) refuse the whole write:
                // step down to the last shape they accept, so the directory
                // entry stays current until firestore.rules is deployed.
                for (const payload of [withMascot, withCard, withRewards, base]) {
                    try {
                        await setDoc(profileRef, payload, { merge: true });
                        break;
                    } catch (e) {
                        if (e?.code !== 'permission-denied' || payload === base) throw e;
                    }
                }
            } catch (e) {
                // Non-critical: the private profile is already saved, and the
                // directory entry re-syncs on the next profile change.
                console.error('Failed to sync public profile:', e);
            }
        },

        setSelectedBadgeId: (badgeId) => {
            const next = badgeId || null;
            set({ selectedBadgeId: next });
            try {
                if (next) localStorage.setItem('selectedBadgeId', next);
                else localStorage.removeItem('selectedBadgeId');
            } catch (_) { /* ignore */ }
            get().savePreferences({ selectedBadgeId: next });
            get().syncPublicProfile();
        },

        setNewlyUnlockedBadge: (badge) => set({ newlyUnlockedBadge: badge }),
        clearNewlyUnlockedBadge: () => set({ newlyUnlockedBadge: null }),

        // Resolves true once saved. A save that did not happen used to be
        // silent: the new name showed until the next load, then the old one
        // came back (2026-11-04). Now it reverts at once and offers Retry.
        setDisplayName: async (name) => {
            const previous = get().displayName;
            set({ displayName: name });
            const status = await get().savePreferences({ displayName: name });
            if (status !== 'saved') {
                if (get().displayName === name) set({ displayName: previous });
                toast.error(t('toast.displayNameSaveError'), {
                    actions: [{ label: t('toast.retry'), onClick: () => get().setDisplayName(name) }],
                });
                return false;
            }
            get().syncPublicProfile();
            return true;
        },

        setTrainerSprite: (spriteId) => {
            const next = spriteId || null;
            // Picking a sprite implies wanting to use it; clearing it falls back
            // to the partner Pokémon. Saves the user a second click.
            const nextPreference = next ? 'trainer' : 'pokemon';
            set({ trainerSprite: next, avatarPreference: nextPreference });
            get().savePreferences({ trainerSprite: next, avatarPreference: nextPreference });
            get().syncPublicProfile();
        },

        setAvatarPreference: (preference) => {
            const next = preference === 'trainer' ? 'trainer' : 'pokemon';
            set({ avatarPreference: next });
            get().savePreferences({ avatarPreference: next });
            get().syncPublicProfile();
        },

        setGreetingPokemon: (selection) => {
            const nextId = typeof selection === 'object' && selection !== null
                ? selection.pokemonId ?? selection.id ?? null
                : selection;
            const nextIsShiny = typeof selection === 'object' && selection !== null
                ? Boolean(selection.isShiny)
                : false;

            set({
                greetingPokemonId: nextId || null,
                greetingPokemonIsShiny: Boolean(nextId) && nextIsShiny,
            });

            if (nextId) {
                try {
                    localStorage.setItem('greetingPokemon', JSON.stringify({ id: nextId, isShiny: nextIsShiny }));
                } catch (_) { /* ignore */ }
            } else {
                try {
                    localStorage.removeItem('greetingPokemon');
                } catch (_) { /* ignore */ }
            }

            get().savePreferences({
                greetingPokemonId: nextId || null,
                greetingPokemon: nextId ? { id: nextId, isShiny: nextIsShiny } : null,
                greetingPokemonIsShiny: Boolean(nextId) && nextIsShiny,
            });
            get().syncPublicProfile();
        },

        // Called right after a guest's team save lands. Once per device (the
        // same flag the old modal's "don't remind me" set), so saving ten teams
        // doesn't mean ten nudges; "Ativar lembretes" in Profile clears it.
        nudgeSyncAfterSave: () => {
            if (!get().isAnonymous) return;
            try {
                if (localStorage.getItem('syncPromptDismissed') === '1') return;
                localStorage.setItem('syncPromptDismissed', '1');
            } catch (_) { return; }
            toast.info(t('modals.syncPromptTitle'), {
                description: t('modals.syncPromptDesc'),
                actions: [{ label: t('modals.syncPromptRegister'), onClick: () => promptSignIn('signUp') }],
            });
        },

        handleDismissSyncPrompt: () => {
            set({ showSyncPrompt: false });
            try {
                localStorage.setItem('syncPromptDismissed', '1');
            } catch (_) { /* ignore */ }
        },

        handleResetSyncPrompt: () => {
            try {
                localStorage.removeItem('syncPromptDismissed');
            } catch (_) { /* ignore */ }
            set({ showSyncPrompt: false });
            toast.info(t('toast.remindersOn'));
            startSyncNudgeTimer();
        },

        handleSignUp: async (email, password) => {
            const current = auth.currentUser;
            if (current && current.isAnonymous) {
                // linkWithCredential upgrades the anonymous account IN PLACE —
                // the uid is unchanged, so PokePuzzle progress is already under
                // the right namespace. No migration needed.
                const credential = EmailAuthProvider.credential(email, password);
                const result = await linkWithCredential(current, credential);

                set({
                    isAnonymous: false,
                    userEmail: result.user.email || email,
                });
                await syncClaimsFromUser(result.user, { forceRefresh: false });

                toast.success(t('toast.accountCreated'), {
                    description: t('toast.accountCreatedDesc', { email: result.user.email || email }),
                });
            } else {
                // No anonymous session to link → a brand-new uid. Migrate any
                // progress saved under the previous anonymous uid (if present).
                const prevAnonUid = current && current.isAnonymous ? current.uid : null;
                const result = await createUserWithEmailAndPassword(auth, email, password);

                if (prevAnonUid && result.user?.uid && prevAnonUid !== result.user.uid) {
                    try {
                        await migratePokePuzzleProgress(prevAnonUid, result.user.uid);
                        set({ pokePuzzleMigrationTick: get().pokePuzzleMigrationTick + 1 });
                    } catch (e) {
                        console.error('PokePuzzle migration on sign-up failed:', e);
                    }
                }
                set({
                    isAnonymous: false,
                    userEmail: result.user.email || email,
                });
                await syncClaimsFromUser(result.user, { forceRefresh: false });
                toast.success(t('toast.welcomeBack', { email: result.user.email || email }));
            }
            set({ showSyncPrompt: false });
        },

        handleSignIn: async (email, password) => {
            // Capture the anonymous uid BEFORE the sign-in switches identities,
            // so we can migrate its PokePuzzle progress onto the account.
            const prevUser = auth.currentUser;
            const prevAnonUid = prevUser && prevUser.isAnonymous ? prevUser.uid : null;

            const result = await signInWithEmailAndPassword(auth, email, password);

            if (prevAnonUid && result.user?.uid && prevAnonUid !== result.user.uid) {
                try {
                    await migratePokePuzzleProgress(prevAnonUid, result.user.uid);
                    set({ pokePuzzleMigrationTick: get().pokePuzzleMigrationTick + 1 });
                } catch (e) {
                    console.error('PokePuzzle migration on sign-in failed:', e);
                }
            }

            set({
                isAnonymous: false,
                userEmail: result.user.email || email,
            });
            await syncClaimsFromUser(result.user, { forceRefresh: false });
            toast.success(t('toast.signedIn', { email: result.user.email || email }));
            set({ showSyncPrompt: false });
        },

        // Proves the person at the keyboard knows the password before anything
        // sensitive — and refreshes the sign-in, which Firebase demands anyway
        // (auth/requires-recent-login) for a password change or a deletion.
        reauthenticate: async (currentPassword) => {
            const user = auth.currentUser;
            if (!user || user.isAnonymous || !user.email) throw Object.assign(new Error('No account'), { code: 'auth/no-current-user' });
            await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
            return user;
        },

        // Step 2 of the password flow; step 1 was `reauthenticate`, which is
        // what makes Firebase accept this (auth/requires-recent-login otherwise).
        setNewPassword: async (newPassword) => {
            const user = auth.currentUser;
            if (!user || user.isAnonymous) throw Object.assign(new Error('No account'), { code: 'auth/no-current-user' });
            await updatePassword(user, newPassword);
        },

        // Sign in with Google (2026-11-12): a guest is upgraded in place (same
        // uid — nothing moves); an existing Google account is signed into, and
        // the guest's PokéPuzzle progress follows it like an email sign-in.
        // The Google name becomes the trainer's name only if they have none —
        // the account's saved name wins when it hydrates. The module (and the
        // popup resolver with it) loads only when the button is pressed.
        // Throws Firebase's error: the caller says it (prettifyAuthError) or
        // stays quiet when the trainer closed the popup (isAuthCancel).
        handleGoogleSignIn: async () => {
            const { googleSignIn } = await import('../services/googleAuth');
            const { user, linked, isNewUser, previousUid } = await googleSignIn();
            if (previousUid && user?.uid && previousUid !== user.uid) {
                try {
                    await migratePokePuzzleProgress(previousUid, user.uid);
                    set({ pokePuzzleMigrationTick: get().pokePuzzleMigrationTick + 1 });
                } catch (e) {
                    console.error('PokePuzzle migration on Google sign-in failed:', e);
                }
            }
            const email = user?.email || '';
            set({
                isAnonymous: false,
                userEmail: email,
                showSyncPrompt: false,
            });
            await syncClaimsFromUser(user, { forceRefresh: false });
            const googleName = String(user?.displayName || '').trim().slice(0, 24);
            if (googleName && !get().displayName) {
                set({ displayName: googleName });
                get().savePreferences({ displayName: googleName }).then((status) => {
                    if (status === 'saved') get().syncPublicProfile();
                }, () => { /* the preferences sync after hydration carries it */ });
            }
            if (linked) {
                toast.success(t('toast.accountCreated'), { description: t('toast.accountCreatedDesc', { email }) });
            } else {
                toast.success(t('toast.signedIn', { email }));
            }
            return { linked, isNewUser, name: googleName };
        },

        sendPasswordReset: async (email) => {
            await sendPasswordResetEmail(auth, email);
        },

        // The full-screen hand-off between sessions (SessionTransition in
        // AppLayout): leaving an account is a change of place, so it reads as
        // one — a moment on the Poké Ball, then Home — instead of the profile
        // silently re-rendering as a guest's.
        sessionTransition: null,

        // Data first, auth record last: once the user is gone the rules no longer
        // let anyone delete what they owned. Reauthenticating up front means the
        // final deleteUser can't fail on a stale sign-in after the data is gone.
        // `onStage` lets the dialog show each step as it happens.
        deleteAccount: async (currentPassword, onStage = () => {}) => {
            onStage('verify');
            const user = await get().reauthenticate(currentPassword);
            onStage('data');
            await disablePush({ userId: user.uid });
            await deleteUserData(user.uid);
            onStage('account');
            clearAuthSnapshot();
            leavingSession = true;
            try {
                await deleteUser(user);
            } catch (e) {
                leavingSession = false;
                throw e;
            }
            onStage('done');
            await get().leaveSession('deleted');
        },

        // Shows the transition, holds it long enough to be read, then erases
        // the trainer from this device (utils/sessionWipe.js) and reloads Home,
        // so the guest that follows starts from nothing: every store re-reads
        // the emptied storage, every listener of the old account is gone. The
        // cover stays up through the reload; the toast is handed to the next
        // page (LEFT_SESSION_KEY, read in initAuth).
        leaveSession: async (kind, work) => {
            leavingSession = true;
            // Immediately drop privileged state in memory and synchronously
            // tear down all registered Firestore listeners before signOut().
            set({ sessionTransition: { kind }, isAdmin: false, specialBadge: null, claimsVersion: null });
            runSessionCleanup();
            const minimum = new Promise((resolve) => setTimeout(resolve, 900));
            try {
                await Promise.all([work?.(), minimum]);
            } catch (e) {
                leavingSession = false;
                set({ sessionTransition: null });
                throw e;
            }
            broadcastSessionEnd(kind);
            // Home first, so a view with a beforeunload guard (a quiz mid-run)
            // has unmounted before the reload asks it.
            navigateTo('/');
            await new Promise((resolve) => setTimeout(resolve, 50));
            wipeBrowserUserStorage();
            try { sessionStorage.setItem(LEFT_SESSION_KEY, kind); } catch (_) { /* no toast then */ }
            window.location.reload();
        },

        handleSignOut: async () => {
            try {
                // Drop the cached identity immediately so a reload mid-sign-out
                // can't briefly boot as the logged-in user. onAuthStateChanged
                // will then write a fresh anonymous snapshot.
                clearAuthSnapshot();
                const { userId, isAnonymous } = get();
                await get().leaveSession('signOut', async () => {
                    // This device stops receiving the account's pushes.
                    if (userId && !isAnonymous) await disablePush({ userId });
                    await signOut(auth);
                });
            } catch (e) {
                toast.error(t('toast.signOutError'), {
                    actions: [{ label: t('toast.retry'), onClick: () => get().handleSignOut() }],
                });
            }
        }
    };
});

/** Record a journey mark from outside React (stores, handlers). */
export const markJourney = (mark) => useAuthStore.getState().markJourney(mark);

// A game marked played (hooks/useGamesToday.markGameDone) is saved to the account too.
setGamesToAccount((gamesToday) => useAuthStore.getState().savePreferences({ gamesToday }));
// Phase 3 ("Fantasminha de plantão") state is saved to the account whenever it advances.
setRoundToAccount((mascotRound) => useAuthStore.getState().savePreferences({ mascotRound }));
setEggToAccount((mascotEgg) => useAuthStore.getState().savePreferences({ mascotEgg }));
setMimeToAccount((dailyMime) => useAuthStore.getState().savePreferences({ dailyMime }));
setFeedbackPulseToAccount((feedbackPulse) => useAuthStore.getState().savePreferences({ feedbackPulse }));

/**
 * What friends see of this trainer's mascot (`publicProfiles.mascot`):
 * `{ tone, hat }` resolved (a persona's tone and outfit become the real ones),
 * or null when the trainer keeps them private.
 */
export function publicMascot(prefs, trainerProfile) {
    if (!prefs || prefs.share === false) return null;
    const persona = derivePersona(trainerProfile);
    const tone = prefs.tone === 'brand' ? null
        : prefs.tone === 'persona' ? (persona?.tone || null)
            : prefs.tone === 'shiny' ? (prefs.shinyFound ? 'shiny' : null)
                : prefs.tone;
    return { tone: tone || null, hat: costumeHat(prefs.costume, persona?.id) || null };
}

// The ghost friends see follows Profile → Mascote, a moment after the last change.
let mascotSyncTimer = 0;
useMascotStore.subscribe((state, prev) => {
    const a = state.prefs;
    const b = prev.prefs;
    if (
        a.tone === b.tone
        && a.costume === b.costume
        && a.share === b.share
        && a.form === b.form
        && a.reactions === b.reactions
        && a.shinyFound === b.shinyFound
    ) return;
    useAuthStore.getState().savePreferences({ mascotPrefs: a });
    if (a.tone === b.tone && a.costume === b.costume && a.share === b.share) return;
    clearTimeout(mascotSyncTimer);
    mascotSyncTimer = setTimeout(() => useAuthStore.getState().syncPublicProfile(), 1500);
});
