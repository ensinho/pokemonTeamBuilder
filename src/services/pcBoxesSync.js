import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { appId } from '../constants/firebase';
import { normalizePcBoxes } from '../utils/pcBoxes';

/**
 * PC Boxes Organizer persistence (`users/{uid}/pcBoxes/boxes`).
 * Owner-only under `users/{userId}/{document=**}`; erased with the account
 * (`services/accountDeletion.js` USER_COLLECTIONS).
 */
const boxesRef = (uid) => doc(db, `artifacts/${appId}/users/${uid}/pcBoxes`, 'boxes');

export async function loadAccountPcBoxes(uid) {
    if (!db || !uid) return null;
    try {
        const snap = await getDoc(boxesRef(uid));
        return snap.exists() ? normalizePcBoxes(snap.data()?.store) : null;
    } catch (_) {
        return null;
    }
}

export async function saveAccountPcBoxes(uid, store) {
    if (!db || !uid) return false;
    try {
        const clean = normalizePcBoxes(store);
        await setDoc(boxesRef(uid), { store: clean, updatedAt: Date.now() });
        return true;
    } catch (_) {
        return false;
    }
}
