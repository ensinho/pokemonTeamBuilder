import { create } from 'zustand';
import { track } from '../services/analytics';

/**
 * The team comparison is a dialog, not a page: any place that shows a saved
 * team opens it with that team on the left (`openTeamCompare(id, source)`),
 * and AppLayout mounts `TeamCompareModal` while it is open. The right side
 * starts empty and the modal picks the most useful opponent (the active team,
 * else the newest other one).
 */
export const useTeamCompareStore = create((set) => ({
    isOpen: false,
    leftId: null,
    rightId: null,
    // 'teams' (another saved team) or 'gym' (a leader of gym-leaders.json).
    against: 'teams',
    // The leader on the right: `{ game, leader }` (utils/gymTeam.js leaderKey), either null for "the trainer's
    // own": their Badge Case's game and its next leader.
    rival: { game: null, leader: null },
    open: (leftId = null, rightId = null) => set({ isOpen: true, leftId, rightId, against: 'teams' }),
    openGym: (leftId = null, rival = null) => set({ isOpen: true, leftId, against: 'gym', rival: rival || { game: null, leader: null } }),
    close: () => set({ isOpen: false }),
    setLeft: (leftId) => set({ leftId }),
    setRight: (rightId) => set({ rightId }),
    setAgainst: (against) => set({ against }),
    setRival: (rival) => set({ rival }),
}));

/** `source` names the shortcut, for the funnel (docs/modules/analytics.md). */
export const openTeamCompare = (leftId, source) => {
    track('team_compare_open', { source });
    useTeamCompareStore.getState().open(leftId);
};

/** The same dialog against a gym leader; `rival` (`{ game, leader }`) names one. */
export const openGymCompare = (leftId, source, rival = null) => {
    track('team_compare_open', { source, against: 'gym' });
    useTeamCompareStore.getState().openGym(leftId, rival);
};
