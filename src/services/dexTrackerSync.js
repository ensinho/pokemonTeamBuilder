import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { appId } from '../constants/firebase';
import { normalizeDexTracker } from '../utils/dexTracker';

/**
 * Per-game Pokédex Seen/Caught progress in the account (`users/{uid}/dexTracker/progress`).
 * Owner-only under the existing `users/{userId}/{document=**}` rule; erased with
 * the account (`services/accountDeletion.js` USER_COLLECTIONS).
 */
const trackerRef = (uid) => doc(db, `artifacts/${appId}/users/${uid}/dexTracker`, 'progress');

export async function loadAccountDexTracker(uid) {
    if (!db || !uid) return null;
    try {
        const snap = await getDoc(trackerRef(uid));
        return snap.exists() ? normalizeDexTracker(snap.data()?.store) : null;
    } catch (_) {
        return null;
    }
}

export async function saveAccountDexTracker(uid, store) {
    if (!db || !uid) return false;
    try {
        const clean = normalizeDexTracker(store);
        await setDoc(trackerRef(uid), { store: clean, updatedAt: Date.now() });
        return true;
    } catch (_) {
        return false;
    }
}
