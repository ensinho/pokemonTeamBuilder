import { analyzeTeam, rateTeam } from './teamAnalysis';
import { resolveMembers } from './homeStatus';

/**
 * The order of My Teams (2026-12-30, asked for by users): by last edit, by the
 * team's rating, by its members' base stats, by name, or the trainer's own
 * ranking. Pure; the view hands in the teams (newest first, as Firestore sends
 * them) and what it knows about each.
 *
 * The ranking is one list of team ids — `{ ids: [teamId…], updatedAt }` — kept
 * like the Badge Case: localStorage + the preferences doc, the copy touched
 * last winning whole. Not a field per team: moving one team would rewrite many
 * documents, and saving a team replaces its document.
 */

export const TEAM_SORTS = ['recent', 'rating', 'stats', 'name', 'manual'];
export const DEFAULT_TEAM_SORT = 'recent';

const MAX_RANKED = 500;

export const normalizeTeamRanking = (raw) => {
    const value = raw && typeof raw === 'object' ? raw : {};
    const ids = Array.isArray(value.ids)
        ? [...new Set(value.ids.filter((id) => typeof id === 'string' && id && id.length <= 128))].slice(0, MAX_RANKED)
        : [];
    return {
        ids,
        updatedAt: Number.isFinite(value.updatedAt) && value.updatedAt > 0 ? value.updatedAt : null,
    };
};

/** Two copies (this device, the account): the one touched last, whole. */
export const mergeTeamRankings = (local, remote) => {
    const a = normalizeTeamRanking(local);
    const b = normalizeTeamRanking(remote);
    return (b.updatedAt || 0) > (a.updatedAt || 0) ? b : a;
};

const statTotal = (baseStats) => Object.values(baseStats || {}).reduce((sum, value) => sum + (Number(value) || 0), 0);

/**
 * What a team is ordered by: the shared rating and the average base stat total
 * of its members (null while none is known).
 */
export const teamFigures = (team, indexById = new Map()) => {
    const typesById = { get: (id) => indexById.get(id)?.types || [] };
    const members = resolveMembers(team, typesById);
    const totals = members.map((m) => statTotal(indexById.get(m.id)?.baseStats)).filter((n) => n > 0);
    return {
        rating: rateTeam(analyzeTeam(members).teamAnalysis, members.length),
        avgBst: totals.length ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length) : null,
    };
};

/** The teams in the trainer's order; one never ranked comes after, as it was listed. */
export const rankTeams = (teams = [], ranking = null) => {
    const place = new Map((ranking?.ids || []).map((id, i) => [id, i]));
    return [...teams].sort((a, b) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity) || 0);
};

/**
 * @param {object[]} teams                newest first
 * @param {string} mode                   one of TEAM_SORTS
 * @param {{ figures?: Map<string, object>, ranking?: object, language?: string }} [options]
 * @returns {object[]} a new array; ties keep the newest first
 */
export const sortTeams = (teams = [], mode = DEFAULT_TEAM_SORT, { figures = new Map(), ranking = null, language = 'en' } = {}) => {
    const by = (figure) => [...teams].sort((a, b) => figure(b) - figure(a));
    if (mode === 'rating') return by((team) => figures.get(team.id)?.rating.score ?? 0);
    if (mode === 'stats') return by((team) => figures.get(team.id)?.avgBst ?? 0);
    if (mode === 'name') {
        return [...teams].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), language, { numeric: true, sensitivity: 'base' }));
    }
    if (mode === 'manual') return rankTeams(teams, ranking);
    return [...teams];
};

/** Move one team to a position (0 = first) of the trainer's order. */
export const moveInRanking = (teams = [], ranking = null, teamId, position, now = Date.now()) => {
    const ids = rankTeams(teams, ranking).map((team) => team.id);
    const from = ids.indexOf(teamId);
    if (from < 0) return normalizeTeamRanking(ranking);
    ids.splice(from, 1);
    ids.splice(Math.max(0, Math.min(position, ids.length)), 0, teamId);
    return { ids, updatedAt: now };
};
