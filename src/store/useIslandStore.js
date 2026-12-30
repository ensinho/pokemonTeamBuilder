import { create } from 'zustand';

/**
 * Where the day's island meets the dock on a phone (2026-12-30): the Jogos tab
 * says it is there (`hasTab` — some personas give that slot to another page,
 * and a dockless screen has none), and the island says when it is tucked into
 * it (`docked`: the day it would be showing). Session-only, two writers:
 * `LiveIsland` and `DockTab`.
 */
export const useIslandStore = create((set) => ({
    hasTab: false,
    docked: null, // { played, total, mood } | null
    setHasTab: (hasTab) => set({ hasTab }),
    setDocked: (docked) => set({ docked }),
}));
