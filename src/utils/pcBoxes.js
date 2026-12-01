/**
 * Pure PC Boxes Organizer (Bill's PC style, 2026-12-01).
 *
 * Classic 30-slot boxes (6 × 5) with customizable names, type-toned
 * wallpapers, move/swap within or across boxes, shiny toggle, short trainer
 * notes, and sorting. Pure functions so every operation is unit-tested.
 */

import { TYPE_IDS } from './typeMatchups.js';

export const PC_BOXES_STORAGE_KEY = 'ptb:pcBoxes:v1';
export const PC_BOXES_VERSION = 1;
export const BOX_SLOTS = 30;
export const MAX_BOXES = 32;
export const MAX_BOX_NAME = 28;
export const MAX_NOTE_LENGTH = 36;

export const BOX_WALLPAPERS = TYPE_IDS;

const VALID_WALLPAPERS = new Set(BOX_WALLPAPERS);
const DEFAULT_WALLPAPERS = ['water', 'grass', 'fire'];

const isValidDexId = (id) => Number.isInteger(id) && id > 0 && id < 100000;

const emptySlots = () => Array.from({ length: BOX_SLOTS }, () => null);

export const cleanSlotEntry = (raw) => {
    if (!raw || typeof raw !== 'object') return null;
    const id = Number(raw.id);
    if (!isValidDexId(id)) return null;
    const entry = { id };
    if (raw.shiny) entry.shiny = true;
    if (typeof raw.note === 'string' && raw.note.trim()) {
        entry.note = raw.note.trim().slice(0, MAX_NOTE_LENGTH);
    }
    return entry;
};

export const createBox = (index = 0, { id, name, wallpaper } = {}) => ({
    id: typeof id === 'string' && id.trim() ? id.trim().slice(0, 36) : `box-${index + 1}`,
    name: typeof name === 'string' && name.trim() ? name.trim().slice(0, MAX_BOX_NAME) : `Box ${index + 1}`,
    wallpaper: VALID_WALLPAPERS.has(wallpaper) ? wallpaper : DEFAULT_WALLPAPERS[index % DEFAULT_WALLPAPERS.length],
    slots: emptySlots(),
});

export function createDefaultBoxes() {
    const boxes = [
        createBox(0, { id: 'box-1', name: 'Box 1', wallpaper: 'water' }),
        createBox(1, { id: 'box-2', name: 'Box 2', wallpaper: 'grass' }),
        createBox(2, { id: 'box-3', name: 'Box 3', wallpaper: 'fire' }),
    ];
    return {
        v: PC_BOXES_VERSION,
        currentId: boxes[0].id,
        boxes,
        updatedAt: 0,
    };
}

export function normalizePcBoxes(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.boxes) || raw.boxes.length === 0) {
        return createDefaultBoxes();
    }
    const seenIds = new Set();
    const boxes = [];
    for (let i = 0; i < raw.boxes.length && boxes.length < MAX_BOXES; i += 1) {
        const item = raw.boxes[i];
        if (!item || typeof item !== 'object') continue;
        let id = typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 36) : `box-${i + 1}`;
        while (seenIds.has(id)) id = `${id}-${boxes.length + 1}`;
        seenIds.add(id);

        const slots = emptySlots();
        if (Array.isArray(item.slots)) {
            for (let s = 0; s < BOX_SLOTS; s += 1) {
                slots[s] = cleanSlotEntry(item.slots[s]);
            }
        }
        boxes.push({
            id,
            name: typeof item.name === 'string' && item.name.trim()
                ? item.name.trim().slice(0, MAX_BOX_NAME)
                : `Box ${boxes.length + 1}`,
            wallpaper: VALID_WALLPAPERS.has(item.wallpaper) ? item.wallpaper : DEFAULT_WALLPAPERS[boxes.length % DEFAULT_WALLPAPERS.length],
            slots,
        });
    }
    if (boxes.length === 0) return createDefaultBoxes();
    const currentId = boxes.some((b) => b.id === raw.currentId) ? raw.currentId : boxes[0].id;
    const updatedAt = Number.isFinite(raw.updatedAt) && raw.updatedAt > 0 ? raw.updatedAt : 0;
    return { v: PC_BOXES_VERSION, currentId, boxes, updatedAt };
}

export function mergePcBoxes(local, remote) {
    const here = normalizePcBoxes(local);
    const there = normalizePcBoxes(remote);
    if (there.updatedAt > here.updatedAt) {
        return { ...there, currentId: there.boxes.some((b) => b.id === here.currentId) ? here.currentId : there.boxes[0].id };
    }
    return here;
}

export function samePcBoxes(a, b) {
    const na = normalizePcBoxes(a);
    const nb = normalizePcBoxes(b);
    return JSON.stringify(na.boxes) === JSON.stringify(nb.boxes);
}

export const countBoxedPokemon = (store) => (store?.boxes || [])
    .reduce((sum, box) => sum + (box.slots || []).filter(Boolean).length, 0);

export const countBoxSlots = (box) => (box?.slots || []).filter(Boolean).length;

export function selectBox(store, boxId) {
    const clean = normalizePcBoxes(store);
    if (!clean.boxes.some((b) => b.id === boxId)) return clean;
    return { ...clean, currentId: boxId };
}

export function addBox(store, { name, wallpaper } = {}, now = Date.now()) {
    const clean = normalizePcBoxes(store);
    if (clean.boxes.length >= MAX_BOXES) return clean;
    const nextIndex = clean.boxes.length;
    const existingIds = new Set(clean.boxes.map((b) => b.id));
    let id = `box-${nextIndex + 1}`;
    let salt = nextIndex + 1;
    while (existingIds.has(id)) {
        salt += 1;
        id = `box-${salt}`;
    }
    const nextBox = createBox(nextIndex, {
        id,
        name: name || `Box ${nextIndex + 1}`,
        wallpaper: wallpaper || BOX_WALLPAPERS[nextIndex % BOX_WALLPAPERS.length],
    });
    return {
        ...clean,
        currentId: nextBox.id,
        boxes: [...clean.boxes, nextBox],
        updatedAt: now,
    };
}

export function renameBox(store, boxId, name, now = Date.now()) {
    const clean = normalizePcBoxes(store);
    const trimmed = String(name || '').trim().slice(0, MAX_BOX_NAME);
    if (!trimmed) return clean;
    return {
        ...clean,
        boxes: clean.boxes.map((b) => (b.id === boxId ? { ...b, name: trimmed } : b)),
        updatedAt: now,
    };
}

export function setBoxWallpaper(store, boxId, wallpaper, now = Date.now()) {
    const clean = normalizePcBoxes(store);
    if (!VALID_WALLPAPERS.has(wallpaper)) return clean;
    return {
        ...clean,
        boxes: clean.boxes.map((b) => (b.id === boxId ? { ...b, wallpaper } : b)),
        updatedAt: now,
    };
}

export function deleteBox(store, boxId, now = Date.now()) {
    const clean = normalizePcBoxes(store);
    if (clean.boxes.length <= 1) return clean;
    const boxes = clean.boxes.filter((b) => b.id !== boxId);
    if (boxes.length === clean.boxes.length) return clean;
    const currentId = clean.currentId === boxId ? boxes[0].id : clean.currentId;
    return { ...clean, currentId, boxes, updatedAt: now };
}

export function setBoxSlot(store, boxId, slotIndex, entry, now = Date.now()) {
    const clean = normalizePcBoxes(store);
    if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= BOX_SLOTS) return clean;
    const sanitized = entry ? cleanSlotEntry(entry) : null;
    return {
        ...clean,
        boxes: clean.boxes.map((b) => {
            if (b.id !== boxId) return b;
            const slots = [...b.slots];
            slots[slotIndex] = sanitized;
            return { ...b, slots };
        }),
        updatedAt: now,
    };
}

export function addPokemonToBox(store, boxId, entry, now = Date.now()) {
    const clean = normalizePcBoxes(store);
    const sanitized = cleanSlotEntry(entry);
    if (!sanitized) return { store: clean, slotIndex: -1 };
    const box = clean.boxes.find((b) => b.id === boxId);
    if (!box) return { store: clean, slotIndex: -1 };
    const slotIndex = box.slots.findIndex((s) => s === null);
    if (slotIndex === -1) return { store: clean, slotIndex: -1 };
    return {
        store: setBoxSlot(clean, boxId, slotIndex, sanitized, now),
        slotIndex,
    };
}

/**
 * Move or swap two slots — works within one box or across two different boxes.
 */
export function moveOrSwapSlot(store, fromBoxId, fromIndex, toBoxId, toIndex, now = Date.now()) {
    const clean = normalizePcBoxes(store);
    if (
        !Number.isInteger(fromIndex) || fromIndex < 0 || fromIndex >= BOX_SLOTS
        || !Number.isInteger(toIndex) || toIndex < 0 || toIndex >= BOX_SLOTS
    ) return clean;
    if (fromBoxId === toBoxId && fromIndex === toIndex) return clean;

    const fromBox = clean.boxes.find((b) => b.id === fromBoxId);
    const toBox = clean.boxes.find((b) => b.id === toBoxId);
    if (!fromBox || !toBox) return clean;

    const sourceItem = fromBox.slots[fromIndex];
    const targetItem = toBox.slots[toIndex];
    if (!sourceItem && !targetItem) return clean;

    return {
        ...clean,
        boxes: clean.boxes.map((b) => {
            if (b.id === fromBoxId && b.id === toBoxId) {
                const slots = [...b.slots];
                slots[toIndex] = sourceItem;
                slots[fromIndex] = targetItem;
                return { ...b, slots };
            }
            if (b.id === fromBoxId) {
                const slots = [...b.slots];
                slots[fromIndex] = targetItem;
                return { ...b, slots };
            }
            if (b.id === toBoxId) {
                const slots = [...b.slots];
                slots[toIndex] = sourceItem;
                return { ...b, slots };
            }
            return b;
        }),
        updatedAt: now,
    };
}

/**
 * Move a Pokémon from one box into the first open slot of another box.
 */
export function transferToBox(store, fromBoxId, fromIndex, toBoxId, now = Date.now()) {
    const clean = normalizePcBoxes(store);
    if (fromBoxId === toBoxId) return { store: clean, targetIndex: -1 };
    const fromBox = clean.boxes.find((b) => b.id === fromBoxId);
    const toBox = clean.boxes.find((b) => b.id === toBoxId);
    if (!fromBox || !toBox) return { store: clean, targetIndex: -1 };
    const item = fromBox.slots[fromIndex];
    if (!item) return { store: clean, targetIndex: -1 };
    const targetIndex = toBox.slots.findIndex((s) => s === null);
    if (targetIndex === -1) return { store: clean, targetIndex: -1 };
    return {
        store: moveOrSwapSlot(clean, fromBoxId, fromIndex, toBoxId, targetIndex, now),
        targetIndex,
    };
}

export function clearBox(store, boxId, now = Date.now()) {
    const clean = normalizePcBoxes(store);
    return {
        ...clean,
        boxes: clean.boxes.map((b) => (b.id === boxId ? { ...b, slots: emptySlots() } : b)),
        updatedAt: now,
    };
}

/**
 * Sort all Pokémon in a box by 'dex' | 'name' | 'type' and compact them to the front.
 */
export function sortBox(store, boxId, mode, indexMap, now = Date.now()) {
    const clean = normalizePcBoxes(store);
    return {
        ...clean,
        boxes: clean.boxes.map((b) => {
            if (b.id !== boxId) return b;
            const filled = b.slots.filter(Boolean);
            const info = (entry) => indexMap?.get?.(entry.id) || null;
            filled.sort((a, bEntry) => {
                const ma = info(a);
                const mb = info(bEntry);
                if (mode === 'name') {
                    return String(ma?.name || a.id).localeCompare(String(mb?.name || bEntry.id));
                }
                if (mode === 'type') {
                    const ta = ma?.types?.[0] || 'zzz';
                    const tb = mb?.types?.[0] || 'zzz';
                    if (ta !== tb) return ta.localeCompare(tb);
                }
                const dexA = ma?.baseId || a.id;
                const dexB = mb?.baseId || bEntry.id;
                return (dexA - dexB) || (a.id - bEntry.id);
            });
            const slots = emptySlots();
            filled.forEach((entry, idx) => { slots[idx] = entry; });
            return { ...b, slots };
        }),
        updatedAt: now,
    };
}
