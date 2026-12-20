/**
 * Pure helpers for async battles: the format constants and, more importantly,
 * the derivation of *what the viewer may do right now* from a battle document.
 *
 * That derivation lives here rather than in the view because it's the part that
 * silently goes wrong — offering "accept" to the challenger, or a "start" button
 * before both teams are in. The security rules enforce the same transitions
 * server-side; this keeps the UI from ever proposing one that would be rejected.
 */

import { buildShowdownExportText } from './showdownExport';

/** Locked decisions — see docs/plans/friends-and-async-battles.md §2. */
export const BATTLE_FORMAT = 'gen9customgame';
export const BATTLE_LEVEL = 50;

/**
 * Random battles run under Showdown's own random-battle format, not the custom
 * game the built-team battles use, because that is the ruleset the rolled sets
 * are balanced for: Species Clause, Sleep Clause Mod, HP shown as a percentage,
 * and no team preview. Levels are per-Pokémon (a Magikarp lands near 95, an
 * Eternatus near 69), so there is no single `level` to display — see
 * api/_lib/randomTeams.js.
 */
export const RANDOM_BATTLE_FORMAT = 'gen9randombattle';

export const BATTLE_MODES = ['standard', 'random'];

/**
 * Singles or doubles (2026-12-19, F3): chosen with the challenge, fixed by the
 * rules from then on, and the resolver's format follows it at `begin`
 * (`api/_lib/pvpState.js` `pvpFormatFor`). Absent is singles, so every battle
 * from before reads as one.
 */
export const GAME_TYPES = ['singles', 'doubles'];
export const gameTypeOf = (battle) => (battle?.gameType === 'doubles' ? 'doubles' : 'singles');

/**
 * Doubles opens to the admin and the dev friends first — the plan's F3 gate
 * (`docs/plans/battle-season-steven-doubles.md` §5): a real two-account battle
 * on the deploy before everyone. Flip this to open it. Anyone can still
 * *play* a double battle they were challenged to: only creating one is gated.
 */
export const DOUBLES_FOR_EVERYONE = false;
export const canChallengeInDoubles = ({ isAdmin = false, specialBadge = null } = {}) => (
    DOUBLES_FOR_EVERYONE || isAdmin === true || specialBadge === 'dev_friend'
);

/** The format a new challenge starts on: doubles for a trainer whose profile plays doubles, when it is open to them. */
export const defaultGameType = (trainerProfile, allowed) => (
    allowed && trainerProfile?.battleFormat === 'doubles' ? 'doubles' : 'singles'
);

/** A battle whose teams are dealt by the server. Absent mode = the old kind. */
export const isRandomBattle = (battle) => battle?.mode === 'random';

/**
 * Turn a saved team into the Showdown paste the battle engine will import.
 *
 * `buildShowdownExportText` does the formatting; what this adds is what only a
 * battle cares about, both verified against `@pkmn/sim`'s `Teams.import()`:
 *
 *  1. A member with no moves parses to `moves: []`. In a battle that Pokémon can
 *     do nothing but Struggle, which is never what the user meant — so this
 *     reports it instead of silently shipping a dud.
 *  2. A spread written in Stat Points (a Pokémon Champions team) is converted
 *     to the EVs it is worth. The battles run under a mainline ruleset, where
 *     "32 Spe" would be read as 32 EVs — a fully invested Pokémon fighting as
 *     an uninvested one.
 *
 * `entryById` (the species index lookup) lets a member that only kept its id be
 * named by its exact form; without it the name stored on the member is used.
 *
 * @returns {{text: string, errors: Array<{name: string, reason: string}>}}
 */
export const buildBattleTeamText = (teamMembers = [], { entryById } = {}) => {
    const members = (Array.isArray(teamMembers) ? teamMembers : []).filter(Boolean);
    const errors = [];

    if (members.length === 0) {
        return { text: '', errors: [{ name: '', reason: 'empty' }] };
    }

    members.forEach((member) => {
        const moves = (member.customization?.moves || []).filter(Boolean);
        if (moves.length === 0) {
            errors.push({ name: member.name || 'Unknown', reason: 'noMoves' });
        }
    });

    const text = buildShowdownExportText(members, { evScale: 'ev', entryById });

    return { text, errors };
};

export const BATTLE_STATUSES = ['pending', 'open', 'teamSelect', 'active', 'ended', 'declined', 'cancelled'];

/**
 * A public invite posted to the forum, not yet claimed: one player, status
 * 'open'. The first trainer to accept becomes the second player and the battle
 * carries on exactly like an accepted challenge — so this shape only exists
 * between posting and claiming.
 */
export const isPublicInvite = (battle) =>
    Boolean(battle?.isPublicInvite) && battle?.status === 'open';

/** The other player's uid, or null if this battle doesn't involve `userId`. */
export const battleOpponentId = (battle, userId) => {
    if (!battle || !userId) return null;
    const players = Array.isArray(battle.players) ? battle.players : [];
    if (!players.includes(userId)) return null;
    return players.find((id) => id !== userId) || null;
};

/**
 * Everything a view needs to render one battle from the viewer's perspective.
 *
 * Returns null when the battle isn't the viewer's — callers can treat that as
 * "don't render", rather than leaking someone else's battle into the UI.
 */
export const describeBattle = (battle, userId) => {
    // An unclaimed public invite has no opponent yet, so it has to be described
    // before `battleOpponentId` (which would return null and hide it entirely).
    // Both sides of it are meaningful: its author sees a pending invite in their
    // battle list, and a stranger sees something they may claim.
    if (isPublicInvite(battle)) {
        const mine = battle.challenger === userId;
        return {
            battleId: battle.id,
            status: 'open',
            isPublicInvite: true,
            opponentId: null,
            opponentName: null,
            opponentAvatar: null,
            isChallenger: mine,
            myReady: false,
            theirReady: false,
            isOpen: true,
            isOver: false,
            // Nobody owes a move on an invite: it waits on whoever takes it.
            waitingOn: null,
            isRandom: isRandomBattle(battle),
            canAccept: false,
            canDecline: false,
            canCancel: mine,
            canClaim: !mine && Boolean(userId),
            canSubmitTeam: false,
            canStart: false,
            canRollRandomTeams: false,
            canDelete: mine,
        };
    }

    const opponentId = battleOpponentId(battle, userId);
    if (!opponentId) return null;

    const status = BATTLE_STATUSES.includes(battle.status) ? battle.status : 'pending';
    const isChallenger = battle.challenger === userId;
    const ready = battle.ready || {};
    const myReady = ready[userId] === true;
    const theirReady = ready[opponentId] === true;
    const isRandom = isRandomBattle(battle);
    const rolled = Boolean(battle.randomTeamsRolledAt);

    const isOpen = status === 'pending' || status === 'teamSelect';
    const isOver = status === 'ended' || status === 'declined' || status === 'cancelled';

    // Who the battle is waiting on, for the list's "your move" hint.
    let waitingOn = null;
    if (status === 'pending') {
        waitingOn = isChallenger ? 'them' : 'me';
    } else if (status === 'teamSelect') {
        // A random battle never really rests here: neither player owes a team, so
        // whoever has the app open is the one who can ask the server to deal them.
        if (isRandom) waitingOn = 'me';
        else if (!myReady) waitingOn = 'me';
        else if (!theirReady) waitingOn = 'them';
    } else if (status === 'active') {
        // Resolver-owned, updated only once a round actually resolves — see
        // api/battle-turn.js. Empty/absent before the opening bootstrap runs.
        const awaiting = Array.isArray(battle.awaitingChoiceFrom) ? battle.awaitingChoiceFrom : [];
        if (awaiting.includes(userId)) waitingOn = 'me';
        else if (awaiting.includes(opponentId)) waitingOn = 'them';
    }

    return {
        battleId: battle.id,
        status,
        opponentId,
        opponentName: battle.playerNames?.[opponentId] || null,
        opponentAvatar: battle.playerAvatars?.[opponentId] || null,
        isChallenger,
        myReady,
        theirReady,
        isOpen,
        isOver,
        waitingOn,
        isRandom,

        // Actions, matching the transitions firestore.rules permits.
        canAccept: status === 'pending' && !isChallenger,
        canDecline: status === 'pending' && !isChallenger,
        canCancel: status === 'pending' && isChallenger,
        // Nothing to submit and nothing to start in a random battle: the roll
        // deals both teams and flips the battle straight to active.
        canSubmitTeam: status === 'teamSelect' && !myReady && !isRandom,
        // Either player may start it, but only once both teams are locked in.
        canStart: status === 'teamSelect' && myReady && theirReady && !isRandom,
        canRollRandomTeams: isRandom && status === 'teamSelect' && !rolled,
        canDelete: true,
        // Claimed invites keep the flag on the document, but there is nothing
        // left to claim — the battle is an ordinary one from here on.
        isPublicInvite: false,
        canClaim: false,
    };
};

/**
 * Which translation keys describe the "needs attention" browser notification
 * for this battle, from the viewer's own `describeBattle` result — or `null`
 * when nothing currently needs a nudge.
 *
 * Returns keys/params rather than resolved strings so this stays pure and
 * testable without a `t()`; the caller (a hook, which does have one) resolves
 * them. Callers must only fire a notification on the *transition* into a
 * non-null result, not on every render — this alone doesn't debounce.
 */
export const battleAttentionNotice = (view) => {
    if (!view || view.waitingOn !== 'me') return null;
    const params = { name: view.opponentName || null };

    if (view.status === 'pending') {
        return { titleKey: 'battle.notifyChallengeTitle', bodyKey: 'battle.notifyChallengeBody', params };
    }
    if (view.status === 'teamSelect') {
        // "Pick your team" would be a lie for a random battle — there is nothing
        // to pick, the six are waiting to be dealt.
        return view.isRandom
            ? { titleKey: 'battle.notifyRandomTitle', bodyKey: 'battle.notifyRandomBody', params }
            : { titleKey: 'battle.notifyTeamTitle', bodyKey: 'battle.notifyTeamBody', params };
    }
    if (view.status === 'active') {
        return { titleKey: 'battle.notifyTurnTitle', bodyKey: 'battle.notifyTurnBody', params };
    }
    return null;
};

/**
 * Sort key for the battle list: things needing the viewer's attention first,
 * then live battles, then everything finished — each group newest-first.
 */
export const battleSortRank = (described) => {
    if (!described) return 99;
    if (described.waitingOn === 'me') return 0;
    if (described.status === 'active') return 1;
    if (described.waitingOn === 'them') return 2;
    if (described.isOver) return 4;
    return 3;
};
