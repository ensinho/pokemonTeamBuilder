import { CHAMPION_IDS, DEFAULT_CHAMPION } from './challengeChampions';

/**
 * The trainer's Champion Challenge record, as the journeys and badges read it
 * (`facts.challenge`). Built from their own official runs
 * (`challengeRuns`, owner-readable, written only by the server — so a fact
 * here cannot be faked from the client), which makes every count retroactive:
 * a win from before these badges existed counts the day they ship.
 *
 * A day has two officials per champion, one per board (`daily` — the Time do
 * dia, everyone's same team — and `free`, your own team). Practice runs never
 * count.
 *
 * The "both" facts are the original pair, Cynthia and Blue, by name — the
 * badges and missions that read them say so (Coroa Dupla, Rival à Altura, the
 * Grand Slam's four officials) and every day already counted stays counted.
 * Steven (2026-12-19) adds his own fact on top: the day all three fell.
 */

export const TEAM_SIZE = 6;

/** The champions the "both" facts mean. */
export const PAIR = Object.freeze(['cynthia', 'blue']);

/** Runs written before the second champion / the second board carry neither field. */
const championOf = (run) => (CHAMPION_IDS.includes(run.championId) ? run.championId : DEFAULT_CHAMPION);
const boardOf = (run) => (run.board === 'free' || run.board === 'daily'
    ? run.board
    : (run.teamSource === 'saved' ? 'free' : 'daily'));

export const EMPTY_CHALLENGE_RECORD = Object.freeze({
    wins: 0,
    winsBy: Object.freeze({}),
    dailyTeamWins: 0,
    ownTeamWins: 0,
    flawlessWins: 0,
    bothPlayedDays: 0,
    bothWonDays: 0,
    bothDailyWonDays: 0,
    sweepDays: 0,
    tripleWonDays: 0,
});

/**
 * @param {Array<object>} runs  run documents (any order; practice and active ones are skipped)
 * @returns {typeof EMPTY_CHALLENGE_RECORD}
 *   wins            official wins, any champion, any board
 *   winsBy          { cynthia: n, blue: n, steven: n }
 *   dailyTeamWins   wins with the Time do dia
 *   ownTeamWins     wins with a team of your own
 *   flawlessWins    wins with all six still standing
 *   bothPlayedDays  days on which Cynthia and Blue were both faced (a finished official each)
 *   bothWonDays     days on which Cynthia and Blue were both beaten (either board)
 *   bothDailyWonDays days on which Cynthia and Blue were both beaten with the Time do dia
 *   sweepDays       days on which their four officials were won
 *   tripleWonDays   days on which every champion was beaten (either board)
 */
export function summarizeChallengeRuns(runs = []) {
    const days = new Map();
    const winsBy = {};
    let wins = 0;
    let dailyTeamWins = 0;
    let ownTeamWins = 0;
    let flawlessWins = 0;

    for (const run of runs) {
        if (!run || run.practice || !run.dayKey) continue;
        if (run.status !== 'won' && run.status !== 'lost' && run.status !== 'expired') continue;
        const champion = championOf(run);
        const board = boardOf(run);
        const won = run.status === 'won';

        const day = days.get(run.dayKey) || { played: new Set(), won: new Set(), wonDaily: new Set(), pairWins: 0 };
        day.played.add(champion);
        if (won) {
            day.won.add(champion);
            if (PAIR.includes(champion)) day.pairWins += 1;
            if (board === 'daily') day.wonDaily.add(champion);
        }
        days.set(run.dayKey, day);

        if (!won) continue;
        wins += 1;
        winsBy[champion] = (winsBy[champion] || 0) + 1;
        if (board === 'daily') dailyTeamWins += 1;
        else ownTeamWins += 1;
        if ((run.result?.remaining ?? 0) >= TEAM_SIZE) flawlessWins += 1;
    }

    const pair = (set) => PAIR.every((id) => set.has(id));
    let bothPlayedDays = 0;
    let bothWonDays = 0;
    let bothDailyWonDays = 0;
    let sweepDays = 0;
    let tripleWonDays = 0;
    for (const day of days.values()) {
        if (pair(day.played)) bothPlayedDays += 1;
        if (pair(day.won)) bothWonDays += 1;
        if (pair(day.wonDaily)) bothDailyWonDays += 1;
        if (day.pairWins >= PAIR.length * 2) sweepDays += 1;
        if (CHAMPION_IDS.every((id) => day.won.has(id))) tripleWonDays += 1;
    }

    return {
        wins, winsBy, dailyTeamWins, ownTeamWins, flawlessWins, bothPlayedDays, bothWonDays, bothDailyWonDays, sweepDays, tripleWonDays,
    };
}

/** Cynthia or Blue, whichever was beaten fewer times — Rival à Altura reads this. */
export const fewestWinsOverAChampion = (record) =>
    Math.min(...PAIR.map((id) => record?.winsBy?.[id] || 0));
