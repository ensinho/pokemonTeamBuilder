import { describe, it, expect } from 'vitest';
import {
    BOX_SLOTS,
    createDefaultBoxes,
    normalizePcBoxes,
    mergePcBoxes,
    addBox,
    renameBox,
    setBoxWallpaper,
    deleteBox,
    setBoxSlot,
    addPokemonToBox,
    moveOrSwapSlot,
    transferToBox,
    sortBox,
    clearBox,
    countBoxedPokemon,
} from './pcBoxes';

describe('pcBoxes', () => {
    it('creates 3 default 30-slot boxes and adds/moves/swaps Pokémon cleanly', () => {
        let store = createDefaultBoxes();
        expect(store.boxes).toHaveLength(3);
        expect(store.boxes[0].slots).toHaveLength(BOX_SLOTS);

        const r1 = addPokemonToBox(store, 'box-1', { id: 25, shiny: true, note: 'Partner' }, 10);
        expect(r1.slotIndex).toBe(0);
        store = r1.store;

        const r2 = addPokemonToBox(store, 'box-1', { id: 10100 }, 20);
        expect(r2.slotIndex).toBe(1);
        store = r2.store;
        expect(countBoxedPokemon(store)).toBe(2);

        // Swap slot 0 and slot 1 inside Box 1
        store = moveOrSwapSlot(store, 'box-1', 0, 'box-1', 1, 30);
        expect(store.boxes[0].slots[0].id).toBe(10100);
        expect(store.boxes[0].slots[1].id).toBe(25);
        expect(store.boxes[0].slots[1].shiny).toBe(true);

        // Transfer across boxes
        const moved = transferToBox(store, 'box-1', 1, 'box-2', 40);
        expect(moved.targetIndex).toBe(0);
        store = moved.store;
        expect(store.boxes[0].slots[1]).toBeNull();
        expect(store.boxes[1].slots[0].id).toBe(25);
    });

    it('manages boxes (add, rename, wallpaper, delete while keeping at least 1)', () => {
        let store = createDefaultBoxes();
        store = addBox(store, { name: 'Emerald Run', wallpaper: 'dragon' }, 100);
        expect(store.boxes).toHaveLength(4);
        const created = store.boxes[3];
        expect(created.name).toBe('Emerald Run');
        expect(created.wallpaper).toBe('dragon');

        store = renameBox(store, created.id, 'Shinies', 110);
        store = setBoxWallpaper(store, created.id, 'psychic', 120);
        expect(store.boxes[3].name).toBe('Shinies');
        expect(store.boxes[3].wallpaper).toBe('psychic');

        store = deleteBox(store, 'box-1', 130);
        store = deleteBox(store, 'box-2', 140);
        store = deleteBox(store, 'box-3', 150);
        expect(store.boxes).toHaveLength(1);
        // Deleting the last box is a no-op
        store = deleteBox(store, created.id, 160);
        expect(store.boxes).toHaveLength(1);
    });

    it('sorts a box by dex, name, or type and clears cleanly', () => {
        let store = createDefaultBoxes();
        store = setBoxSlot(store, 'box-1', 5, { id: 150 }, 1);
        store = setBoxSlot(store, 'box-1', 12, { id: 1 }, 2);
        store = setBoxSlot(store, 'box-1', 20, { id: 25 }, 3);

        const indexMap = new Map([
            [150, { id: 150, name: 'mewtwo', types: ['psychic'] }],
            [1, { id: 1, name: 'bulbasaur', types: ['grass', 'poison'] }],
            [25, { id: 25, name: 'pikachu', types: ['electric'] }],
        ]);

        store = sortBox(store, 'box-1', 'dex', indexMap, 10);
        expect(store.boxes[0].slots.slice(0, 3).map((s) => s.id)).toEqual([1, 25, 150]);
        expect(store.boxes[0].slots[3]).toBeNull();

        store = sortBox(store, 'box-1', 'type', indexMap, 20);
        expect(store.boxes[0].slots.slice(0, 3).map((s) => s.id)).toEqual([25, 1, 150]);

        store = clearBox(store, 'box-1', 30);
        expect(countBoxedPokemon(store)).toBe(0);
    });

    it('merges local and remote stores preferring the most recent timestamp', () => {
        const local = addPokemonToBox(createDefaultBoxes(), 'box-1', { id: 6 }, 100).store;
        const remote = addPokemonToBox(createDefaultBoxes(), 'box-1', { id: 9 }, 500).store;
        const merged = mergePcBoxes(local, remote);
        expect(merged.boxes[0].slots[0].id).toBe(9);
        expect(normalizePcBoxes(null).boxes).toHaveLength(3);
    });
});
