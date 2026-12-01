import { create } from 'zustand';
import {
    PC_BOXES_STORAGE_KEY,
    mergePcBoxes,
    normalizePcBoxes,
    samePcBoxes,
} from '../utils/pcBoxes';
import { loadAccountPcBoxes, saveAccountPcBoxes } from '../services/pcBoxesSync';

const readLocal = () => {
    if (typeof window === 'undefined') return normalizePcBoxes(null);
    try {
        return normalizePcBoxes(JSON.parse(localStorage.getItem(PC_BOXES_STORAGE_KEY) || 'null'));
    } catch (_) {
        return normalizePcBoxes(null);
    }
};

const writeLocal = (store) => {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(PC_BOXES_STORAGE_KEY, JSON.stringify(store));
    } catch (_) { /* ignore storage quota errors */ }
};

let pushTimer = 0;

export const usePcBoxesStore = create((set, get) => {
    const schedulePush = (uid) => {
        if (!uid) return;
        window.clearTimeout(pushTimer);
        pushTimer = window.setTimeout(() => {
            saveAccountPcBoxes(uid, get().data);
        }, 1200);
    };

    return {
        data: readLocal(),
        syncedUid: null,

        hydrateForUser: async (uid) => {
            if (!uid || get().syncedUid === uid) return;
            const remote = await loadAccountPcBoxes(uid);
            const merged = remote ? mergePcBoxes(get().data, remote) : get().data;
            writeLocal(merged);
            set({ data: merged, syncedUid: uid });
            if ((!remote && merged.updatedAt > 0) || (remote && !samePcBoxes(merged, remote))) {
                saveAccountPcBoxes(uid, merged);
            }
        },

        updateBoxes: (updater, uid) => {
            const current = get().data;
            const next = typeof updater === 'function' ? updater(current) : normalizePcBoxes(updater);
            if (next === current) return current;
            writeLocal(next);
            set({ data: next });
            schedulePush(uid || get().syncedUid);
            return next;
        },
    };
});
