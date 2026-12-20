import { describe, expect, it } from 'vitest';

import logs from './__fixtures__/doublesLogs.json';
import { readMyRequest } from './battleProtocol';
import { readBattleField } from './battleState';
import { toTimeline } from './battleTimeline';
import { asViewer } from './pvpView';
import {
    autoTarget, benchLeft, gimmicksSpent, nextSlot, slotRequest, spreadOf, targetOptions, turnChoice, turnLabel, withTarget,
} from './doublesTurn';

// Real sim logs (gen9doublesubers, @pkmn/sim 0.10.11): Ash's Garchomp and
// Charizard (@ Charizardite Y) against Gary's Magikarp and Caterpie.
const ash = logs.opening.p1;
const field = readBattleField(ash);
const request = readMyRequest(ash);

describe('a double battle, read', () => {
    it('keeps both positions of each side', () => {
        expect(field.doubles).toBe(true);
        expect(field.mine.slots.a.species).toBe('Garchomp');
        expect(field.mine.slots.b.species).toBe('Charizard');
        expect(field.theirs.slots.a.species).toBe('Magikarp');
        expect(field.theirs.slots.b.species).toBe('Caterpie');
        // `active` stays the first position, for every single-battle reader.
        expect(field.mine.active).toBe(field.mine.slots.a);
        // Mine in figures, theirs in percent — per position.
        expect(field.mine.slots.b.hp.max).toBe(360);
        expect(field.theirs.slots.b.hp.pct).toBe(100);
    });

    it('asks each position on its own, with every move\'s target', () => {
        expect(request.doubles).toBe(true);
        expect(request.actives.map((slot) => slot.species)).toEqual(['Garchomp', 'Charizard']);
        expect(request.actives[0].moves.map((move) => move.target)).toEqual(['normal', 'allAdjacent', 'self', 'adjacentAlly']);
        expect(request.actives[1].canMega).toBe(true);
        // The top level is the first position's, as a single battle reads it.
        expect(request.moves).toBe(request.actives[0].moves);
    });

    it('tells the opponent\'s two apart after a double knock-out', () => {
        const after = readBattleField(logs.afterQuake.p1);
        expect(after.theirs.slots.a.fainted).toBe(true);
        expect(after.theirs.slots.b.fainted).toBe(true);
        expect(after.mine.slots.a.hp.current).toBe(378);
        const refilled = readBattleField(logs.refilled.p1);
        expect(refilled.theirs.slots.a.species).toBe('Pidgey');
        expect(refilled.theirs.slots.b.fainted).toBe(true);
    });

    it('puts the position on every moment, and the target\'s on a move', () => {
        const events = toTimeline(logs.afterQuake.p1);
        const quake = events.find((event) => event.type === 'move' && event.move === 'Earthquake');
        expect(quake).toMatchObject({ side: 'p1', slot: 'a', spread: true });
        const faints = events.filter((event) => event.type === 'faint');
        expect(faints.map((event) => `${event.side}${event.slot}`)).toEqual(['p2a', 'p2b']);
        const switches = toTimeline(ash).filter((event) => event.type === 'switch');
        expect(switches.map((event) => `${event.side}${event.slot}`)).toEqual(['p1a', 'p1b', 'p2a', 'p2b']);
    });

    it('reads the same for the trainer who accepted, once the log is theirs', () => {
        const gary = readBattleField(asViewer(logs.opening.p2, 'p2'));
        expect(gary.mine.slots.a.species).toBe('Magikarp');
        expect(gary.mine.slots.b.species).toBe('Caterpie');
        expect(gary.theirs.slots.b.species).toBe('Charizard');
    });
});

describe('targets', () => {
    const [dragonClaw, earthquake, protect, helpingHand] = request.actives[0].moves;

    it('offers the two foes and the partner for a single-target move, the foe in front first', () => {
        const options = targetOptions(dragonClaw, 0, field);
        expect(options.map((option) => option.loc)).toEqual([1, 2, -2]);
        expect(options.map((option) => option.mon?.species)).toEqual(['Magikarp', 'Caterpie', 'Charizard']);
        expect(options.find((option) => option.loc === -2).ally).toBe(true);
        expect(autoTarget(options)).toBeNull();
    });

    it('never asks for a spread or a self move', () => {
        expect(targetOptions(earthquake, 0, field)).toEqual([]);
        expect(targetOptions(protect, 0, field)).toEqual([]);
    });

    it('aims Helping Hand at the partner without asking — from either position', () => {
        expect(autoTarget(targetOptions(helpingHand, 0, field))).toBe(-2);
        expect(autoTarget(targetOptions(helpingHand, 1, field))).toBe(-1);
    });

    it('takes the only foe left standing', () => {
        const refilled = readBattleField(logs.refilled.p1);
        const foeOnly = { target: 'adjacentFoe' };
        expect(autoTarget(targetOptions(foeOnly, 1, refilled))).toBe(1);
    });

    it('puts the target before the gimmick, as the sim reads it', () => {
        expect(withTarget('move 2 mega', 1)).toBe('move 2 1 mega');
        expect(withTarget('move 4', -2)).toBe('move 4 -2');
        expect(withTarget('move 2', null)).toBe('move 2');
    });
});

describe('one turn, two positions', () => {
    it('asks the first, then the second, then sends one line', () => {
        expect(nextSlot(request, [])).toBe(0);
        const picks = [{ choice: 'move 1 1', label: 'Dragon Claw' }];
        expect(nextSlot(request, picks)).toBe(1);
        picks[1] = { choice: 'move 1', label: 'Heat Wave' };
        expect(nextSlot(request, picks)).toBe(-1);
        expect(turnChoice(request, picks)).toBe('move 1 1, move 1');
        expect(turnLabel(picks)).toBe('Dragon Claw · Heat Wave');
    });

    it('turns the second position\'s MEGA off once the first armed one — one Mega a battle', () => {
        const garchompMega = { ...request, actives: request.actives.map((slot) => ({ ...slot, canMega: true })) };
        expect(slotRequest(garchompMega, 1, []).canMega).toBe(true);
        expect(slotRequest(garchompMega, 1, [{ choice: 'move 1 1 mega' }]).canMega).toBe(false);
        expect(gimmicksSpent([{ choice: 'move 1 terastallize' }])).toMatchObject({ terastallize: true, mega: false });
    });

    it('never sends two Pokémon in for the same one on the bench', () => {
        expect(benchLeft(request, []).map((mon) => mon.slot)).toEqual([3]);
        expect(slotRequest(request, 1, [{ choice: 'switch 3' }]).switches).toEqual([]);
    });

    it('refills one position when one is left on the bench, and passes the other', () => {
        const gary = readMyRequest(logs.afterQuake.p2);
        expect(gary.kind).toBe('switch');
        expect(gary.actives.map((slot) => slot.forced)).toEqual([true, true]);
        const picks = [{ choice: 'switch 3', label: 'Pidgey' }];
        expect(nextSlot(gary, picks)).toBe(-1);
        expect(turnChoice(gary, picks)).toBe('switch 3, pass');
    });

    it('passes for a position left empty, and asks only the one standing', () => {
        const gary = readMyRequest(logs.refilled.p2);
        expect(gary.actives[1].fainted).toBe(true);
        expect(nextSlot(gary, [])).toBe(0);
        const picks = [{ choice: 'move 1 1', label: 'Tackle' }];
        expect(nextSlot(gary, picks)).toBe(-1);
        expect(turnChoice(gary, picks)).toBe('move 1 1, pass');
    });

    it('is a single battle\'s one answer when there is one position', () => {
        const single = { kind: 'move', actives: [{ index: 0, moves: [], fainted: false }] };
        expect(turnChoice(single, [{ choice: 'move 2' }])).toBe('move 2');
    });
});

describe('a spread move, on its tile', () => {
    it('says it hits both foes, or warns that it hits the partner too', () => {
        expect(spreadOf({ target: 'allAdjacentFoes' })).toBe('both');
        expect(spreadOf({ target: 'allAdjacent' })).toBe('partner');
        for (const target of ['normal', 'self', 'adjacentAlly', 'all', undefined]) expect(spreadOf({ target })).toBe(null);
    });

    it('is marked as a double battle position, so the tiles know to say it', () => {
        const garchomp = readMyRequest(ash);
        expect(slotRequest(garchomp, 0, []).doubles).toBe(true);
    });
});
