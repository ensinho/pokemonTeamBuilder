import { create } from 'zustand';
import {
    DEX_TRACKER_STORAGE_KEY,
    cycleDexStatus,
    mergeDexTrackers,
    normalizeDexTracker,
    sameDexTrackers,
    setDexStatus,
} from '../utils/dexTracker';
import { loadAccountDexTracker, saveAccountDexTracker } from '../services/dexTrackerSync';

const readLocal = () => {
    if (typeof window === 'undefined') return normalizeDexTracker(null);
    try {
        return normalizeDexTracker(JSON.parse(localStorage.getItem(DEX_TRACKER_STORAGE_KEY) || 'null'));
    } catch (_) {
        return normalizeDexTracker(null);
    }
};

const writeLocal = (store) => {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(DEX_TRACKER_STORAGE_KEY, JSON.stringify(store));
    } catch (_) { /* ignore quota errors */ }
};

let pushTimer = 0;

export const useDexTrackerStore = create((set, get) => {
    const schedulePush = (uid) => {
        if (!uid) return;
        window.clearTimeout(pushTimer);
        pushTimer = window.setTimeout(() => {
            saveAccountDexTracker(uid, get().data);
        }, 1200);
    };

    return {
        data: readLocal(),
        syncedUid: null,

        hydrateForUser: async (uid) => {
            if (!uid || get().syncedUid === uid) return;
            const remote = await loadAccountDexTracker(uid);
            const merged = remote ? mergeDexTrackers(get().data, remote) : get().data;
            writeLocal(merged);
            set({ data: merged, syncedUid: uid });
            if (!remote || !sameDexTrackers(merged, remote)) {
                if (Object.keys(merged.games).length > 0) {
                    saveAccountDexTracker(uid, merged);
                }
            }
        },

        cyclePokemon: (gameKey, pokemonId, uid) => {
            const next = cycleDexStatus(get().data, gameKey, pokemonId, Date.now());
            writeLocal(next);
            set({ data: next });
            schedulePush(uid || get().syncedUid);
            return next;
        },

        setPokemonStatus: (gameKey, pokemonId, status, uid) => {
            const next = setDexStatus(get().data, gameKey, pokemonId, status, Date.now());
            writeLocal(next);
            set({ data: next });
            schedulePush(uid || get().syncedUid);
            return next;
        },
    };
});
