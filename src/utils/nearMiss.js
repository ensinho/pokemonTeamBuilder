import { megaDisplayName } from '../hooks/useMegaStones';
import { sideHp } from './challengeView';

/**
 * The honest "almost" under a loss (2026-12-19, F2 · B4): what was left of
 * the champion's side when the battle ended, read from the log — never a
 * figure the battle didn't produce. A loss with nothing close to say gets no
 * line at all (the result's own rule: a figure that says nothing is left out).
 *
 * - one Pokémon standing, low (≤ 30%): "So close: Metagross was down to 12%."
 * - one standing: "One to go: only Metagross was still standing."
 * - one standing that was never sent out: "One to go: a single Pokémon was left."
 * - three or more knocked out: "You knocked out 4 of 6."
 *
 * @param {string[]} lines the player's log, to the end of the battle
 * @param {{teamSize?: number}} options the champion's team size (6)
 * @returns {{key: string, params: object}|null} a `challenge.nearMiss.*` key
 */
export const LOW_PCT = 30;

export function nearMiss(lines = [], { teamSize = 6 } = {}) {
    const hp = sideHp(lines, 'p2');
    const standing = [...hp].filter(([, pct]) => pct > 0);
    const knockedOut = [...hp].filter(([, pct]) => pct === 0).length;
    const left = teamSize - knockedOut;
    if (left === 1) {
        if (!standing.length) return { key: 'challenge.nearMiss.lastHidden', params: {} };
        const [species, pct] = standing[0];
        const name = /-Mega(-[XY])?$/.test(species) ? megaDisplayName(species) : species;
        if (pct <= LOW_PCT) return { key: 'challenge.nearMiss.lastLow', params: { species: name, pct: Math.max(1, Math.round(pct)) } };
        return { key: 'challenge.nearMiss.lastOne', params: { species: name } };
    }
    if (knockedOut >= 3) return { key: 'challenge.nearMiss.kos', params: { n: knockedOut, total: teamSize } };
    return null;
}
