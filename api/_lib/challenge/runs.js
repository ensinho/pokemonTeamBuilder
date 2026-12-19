import { CHAMPIONS, DEFAULT_CHAMPION, ENGINE_VERSION } from './constants.js';
import { dailyTeamFor } from './dailyTeam.js';
import { nextResetAt, weekdayOf } from './day.js';
import { publicMega } from './megaPool.js';
import { championLineupFor, dayMegaFor, difficultyFor, publicLineup } from './rotation.js';

/**
 * Where the challenge lives in Firestore, and the documents it writes.
 *
 * Runs are **outside** `users/{uid}/`: the rule there gives the owner full
 * write access, and Firestore rules only add permissions, so a run stored there
 * could be marked "won" from the console (plan §3.3). Here the owner may read
 * and delete (account deletion), and only this server writes.
 *
 *   public/data/challengeDays/{day}     anyone reads: lineup (no sets, no wildcard), Time do dia
 *                                       (`{day}_{championId}` for every champion but Cynthia)
 *   challengeRuns/{runId}               owner reads: status, turn, result, curve at the end
 *                                       (ids: officialRunId / practiceRunId below)
 *     rounds/{seq}                      owner reads: p1's log lines per action
 *     secret/state                      nobody reads: seed, teams, choices, AI trace
 *   challengeStats/{uid}                owner reads: streak and records (another champion's
 *                                       under `champions.{id}`, outcome.js statsOf)
 *   public/data/challengeRanks/{day}    anyone reads: the day's two boards (ranking.js), per champion
 *   publicProfiles/{uid}                anyone reads; read here to stamp a ranked row
 *   aiTraining/{id}                     nobody reads: anonymous training rows
 */
export const paths = (appId) => {
    const base = `artifacts/${appId}`;
    return {
        day: (dayKey, championId) => `${base}/public/data/challengeDays/${dayKey}${championSuffix(championId)}`,
        run: (runId) => `${base}/challengeRuns/${runId}`,
        round: (runId, seq) => `${base}/challengeRuns/${runId}/rounds/${String(seq).padStart(4, '0')}`,
        secret: (runId) => `${base}/challengeRuns/${runId}/secret/state`,
        stats: (uid) => `${base}/challengeStats/${uid}`,
        // Doubles (F4) has its own boards beside each champion's: `{day}[_blue]_doubles`.
        ranks: (dayKey, championId, gameType = 'singles') => `${base}/public/data/challengeRanks/${dayKey}${championSuffix(championId)}${gameTypeSuffix(gameType)}`,
        // The weekly season (2026-11-06): beside the days, `week-2026-W45[_blue][_doubles]`.
        week: (weekKey, championId, gameType = 'singles') => `${base}/public/data/challengeRanks/week-${weekKey}${championSuffix(championId)}${gameTypeSuffix(gameType)}`,
        profile: (uid) => `${base}/publicProfiles/${uid}`,
        training: (id) => `${base}/aiTraining/${id}`,
    };
};

/**
 * Every champion but Cynthia carries its id in its document ids — hers are the
 * ids the challenge launched with, so nothing already stored moves.
 */
export const championSuffix = (championId) => (!championId || championId === DEFAULT_CHAMPION ? '' : `_${championId}`);

/** A double battle's documents carry it; a single battle's keep the ids they always had. */
export const gameTypeSuffix = (gameType) => (gameType === 'doubles' ? '_doubles' : '');

/**
 * The official run of one board (ranking.js `boardOf`): the first battle of
 * the day with the Time do dia, and the first with your own team, each count
 * once — so one trainer can stand on both boards. The daily board keeps the
 * original id. A double battle (F4) has its own two boards, `_d`: four
 * officials a champion a day.
 */
export const officialRunId = (uid, dayKey, championId = DEFAULT_CHAMPION, board = 'daily', gameType = 'singles') => (
    `${uid}_${dayKey}${championSuffix(championId)}${board === 'free' ? '_free' : ''}${gameType === 'doubles' ? '_d' : ''}`
);
export const practiceRunId = (officialId, n) => `${officialId}_p${n}`;

/**
 * The public document of the day: what the Home card and the arena show. A
 * champion whose ace is the Mega of the day (Steven) shows it here — forme,
 * types, stone and ability, never its set (Enzo, 2026-12-19: revealed before
 * the battle, so the player can build against it).
 */
export const buildDayDoc = ({ dayKey, championId, aiVersion, nowMs }) => {
    const difficulty = difficultyFor(dayKey);
    const daily = dailyTeamFor(dayKey, championId);
    const doubles = dailyTeamFor(dayKey, championId, 'doubles');
    const mega = dayMegaFor(dayKey, championId);
    return {
        dayKey,
        championId,
        championName: CHAMPIONS[championId].name,
        difficulty,
        challengeKey: difficulty,
        weekday: weekdayOf(dayKey),
        lineup: publicLineup(championLineupFor(dayKey, championId)),
        dailyTeam: { showdownText: daily.showdownText, members: daily.members },
        // The doubles Time do dia (F4): its own rental team, open like the other.
        doublesTeam: { showdownText: doubles.showdownText, members: doubles.members },
        ...(mega ? { mega: publicMega(mega) } : {}),
        nextResetAt: nextResetAt(nowMs),
        engineVersion: ENGINE_VERSION,
        aiVersion,
        createdAt: new Date(nowMs).toISOString(),
    };
};
