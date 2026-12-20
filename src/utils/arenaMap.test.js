import { describe, it, expect } from 'vitest';

import {
    CHAMPION_ROOM, championTiles, encounterAt, encounterTile, faceToward, facesChampion, findPath, isEncounter, isSolid, spawnTile, stepTo, tileFromPoint,
} from './arenaMap';

const map = CHAMPION_ROOM;

const walk = (from, path) => path.reduce((pos, dir) => stepTo(map, pos, dir).pos, from);

describe('the Champion room', () => {
    it('is one DS screen of 16 × 12 tiles', () => {
        expect(map.rows).toHaveLength(12);
        expect(map.rows.every((row) => row.length === 16)).toBe(true);
    });

    it('blocks walls, lamps, the banner and both Champions', () => {
        expect(isSolid(map, 0, 5)).toBe(true);
        expect(isSolid(map, 1, 3)).toBe(true); // lamp
        expect(isSolid(map, 7, 1)).toBe(true); // banner
        expect(isSolid(map, 4, 2)).toBe(true); // Cynthia
        expect(isSolid(map, 11, 2)).toBe(true); // Blue
        expect(isSolid(map, 7, 2)).toBe(true); // Steven spans 7 and 8
        expect(isSolid(map, 8, 2)).toBe(true);
        expect(isSolid(map, 6, 2)).toBe(false); // between Cynthia and him
        expect(isSolid(map, 7, 6)).toBe(false); // the ring is floor
        expect(isSolid(map, -1, 0)).toBe(true); // off the map
    });

    it('bumps into a wall without moving, and turns', () => {
        const start = spawnTile(map);
        const down = stepTo(map, { x: 7, y: 10 }, 'down');
        expect(down.bumped).toBe(false); // the doorway gap
        const blocked = stepTo(map, { x: 1, y: 4 }, 'left');
        expect(blocked).toEqual({ pos: { x: 1, y: 4 }, facing: 'left', bumped: true });
        expect(start).toEqual({ x: 7, y: 10 });
    });

    it('walks the shortest path to a tapped tile, around the lamps', () => {
        const from = spawnTile(map);
        const path = findPath(map, from, { x: 2, y: 3 });
        expect(path).not.toBe(null);
        expect(walk(from, path)).toEqual({ x: 2, y: 3 });
        expect(path.length).toBe(Math.abs(7 - 2) + Math.abs(10 - 3));
    });

    it('stands Cynthia on the left, Blue on the right, the same walk from the door, and Steven on the axis', () => {
        expect(championTiles(map)).toEqual([
            { id: 'cynthia', x: 4, y: 2, span: 1, cx: 4 },
            { id: 'steven', x: 7, y: 2, span: 2, cx: 7.5 },
            { id: 'blue', x: 11, y: 2, span: 1, cx: 11 },
        ]);
        // On the room's axis (x 128), straight ahead of the door.
        expect(championTiles(map)[1].cx * 16 + 8).toBe(128);
        const from = spawnTile(map);
        expect(findPath(map, from, encounterTile(map, 'cynthia')).length).toBe(findPath(map, { x: 8, y: 10 }, encounterTile(map, 'blue')).length);
    });

    it('turns a tap on either Champion into a walk to the tile in front of them', () => {
        for (const champion of championTiles(map)) {
            const from = spawnTile(map);
            const path = findPath(map, from, champion);
            const end = walk(from, path);
            expect(end).toEqual(encounterTile(map, champion.id));
            expect(encounterAt(map, end)).toBe(champion.id);
            expect(isEncounter(map, end)).toBe(true);
            // The walk may end from the side; arriving turns the player up (DsArena arrive).
            expect(facesChampion(map, end, 'up')).toBe(champion.id);
            expect(facesChampion(map, end, 'left')).toBe(null);
        }
        expect(encounterAt(map, { x: 6, y: 3 })).toBe(null);
    });

    it('meets Steven from either tile in front of him, the nearer one from where you are', () => {
        expect(encounterAt(map, { x: 7, y: 3 })).toBe('steven');
        expect(encounterAt(map, { x: 8, y: 3 })).toBe('steven');
        expect(encounterAt(map, { x: 9, y: 3 })).toBe(null);
        // Straight up from the door: the shortest walk of the three.
        expect(findPath(map, spawnTile(map), { x: 7, y: 2 })).toEqual(Array(7).fill('up'));
        expect(walk({ x: 9, y: 4 }, findPath(map, { x: 9, y: 4 }, { x: 7, y: 2 }))).toEqual({ x: 8, y: 3 });
    });

    it('converts DS pixels to tiles', () => {
        expect(tileFromPoint(0, 0)).toEqual({ x: 0, y: 0 });
        expect(tileFromPoint(127, 100)).toEqual({ x: 7, y: 6 });
    });

    it('turns Cynthia toward the player along the longer axis', () => {
        const her = { x: 7, y: 2 };
        expect(faceToward(her, { x: 7, y: 10 })).toBe('down');
        expect(faceToward(her, { x: 7, y: 3 })).toBe('down');
        expect(faceToward(her, { x: 2, y: 3 })).toBe('left');
        expect(faceToward(her, { x: 13, y: 2 })).toBe('right');
        expect(faceToward(her, { x: 4, y: 1 })).toBe('left');
        expect(faceToward(her, { x: 8, y: 1 })).toBe('up');
        expect(faceToward(her, { x: 9, y: 4 })).toBe('down'); // a tie looks vertically
    });
});
