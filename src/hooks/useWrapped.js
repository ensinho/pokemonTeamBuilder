import { useEffect, useMemo, useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useFirestoreTeamsStore } from '../store/useFirestoreTeamsStore';
import { useActiveTeamStore } from '../store/useActiveTeamStore';
import { useRewardsStore } from '../store/useRewardsStore';
import { useRoundStore } from '../store/useRoundStore';
import { useQuizRunsStore } from '../store/useQuizRunsStore';
import { useCategoryGuesserStore } from '../store/useCategoryGuesserStore';
import { useBattlesStore } from '../store/useBattlesStore';
import { useFriendsStore } from '../store/useFriendsStore';
import { useTrainerBadges } from './useTrainerBadges';
import { loadPokemonIndex } from '../services/pokemonDataCache';
import { levelForXp } from '../utils/trainerLevel';
import { buildWrapped } from '../utils/wrapped';

const NO_RUNS = Object.freeze([]);

// The index names a favourite that no team carries; read once per session.
let indexPromise = null;
const pokemonIndexMap = () => {
    if (!indexPromise) {
        indexPromise = loadPokemonIndex()
            .then((list) => new Map(list.map((p) => [p.id, { name: p.name, types: p.types }])))
            .catch(() => { indexPromise = null; return new Map(); });
    }
    return indexPromise;
};

/**
 * The trainer's year as a story (utils/wrapped.js) — the facts the stores
 * already hold, read once, handed to the pure builder. `ready` turns true
 * when the slow parts (the puzzles' listener, the Pokédex index) answered, so
 * the story never starts on a figure that is about to change under it.
 */
export function useWrapped(year) {
    const { stats, unlockedCount, totalBadgesCount, hasLoadedPuzzles } = useTrainerBadges();
    const name = useAuthStore((s) => s.displayName);
    const partnerId = useAuthStore((s) => s.greetingPokemonId);
    const checkins = useAuthStore((s) => s.checkin?.count || 0);
    const savedTeams = useFirestoreTeamsStore((s) => s.savedTeams);
    const favorites = useFirestoreTeamsStore((s) => s.favoritePokemons);
    const currentTeam = useActiveTeamStore((s) => s.currentTeam);
    const xp = useRewardsStore((s) => s.xp);
    const fullDays = useRoundStore((s) => s.round?.fullDays || 0);
    const genRuns = useQuizRunsStore((s) => s.quizRuns) || NO_RUNS;
    const catRuns = useCategoryGuesserStore((s) => s.quizRuns) || NO_RUNS;
    const battles = useBattlesStore((s) => s.battles?.length || 0);
    const friends = useFriendsStore((s) => s.friends?.length || 0);

    const [index, setIndex] = useState(null);
    useEffect(() => {
        let alive = true;
        pokemonIndexMap().then((map) => { if (alive) setIndex(map); });
        return () => { alive = false; };
    }, []);

    const wrapped = useMemo(() => buildWrapped({
        name,
        stats,
        savedTeams,
        currentTeam,
        favorites,
        partnerId,
        quizRuns: [...genRuns, ...catRuns],
        level: levelForXp(xp).level,
        badges: unlockedCount,
        badgesTotal: totalBadgesCount,
        checkins,
        fullDays,
        battles,
        friends,
        index: index || new Map(),
    }, { year }), [name, stats, savedTeams, currentTeam, favorites, partnerId, genRuns, catRuns, xp, unlockedCount, totalBadgesCount, checkins, fullDays, battles, friends, index, year]);

    return { wrapped, ready: Boolean(index) && hasLoadedPuzzles };
}
