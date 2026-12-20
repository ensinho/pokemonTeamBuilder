import { describe, it, expect } from 'vitest';

import {
    RUSH, TEXT_PACE, durationOf, effectOf, initialPlayback, isHardHit, isPlaying, isSilent, playbackReducer, toBeats, toTimeline, withDialogue,
} from './battleTimeline';

const TURN = [
    '|switch|p1a: Pelly|Pelipper, L50, M|160/160',
    '|switch|p2a: Spiritomb|Spiritomb, L50, F|100/100',
    '|turn|1',
    '|move|p1a: Pelly|Hurricane|p2a: Spiritomb',
    '|-supereffective|p2a: Spiritomb',
    '|-damage|p2a: Spiritomb|0 fnt',
    '|faint|p2a: Spiritomb',
    '|move|p2a: Garchomp|Earthquake|p1a: Pelly|[still]',
    '|-immune|p1a: Pelly',
    '|-damage|p1a: Pelly|140/160|[from] item: Life Orb',
    '|-weather|Sandstorm|[upkeep]',
    '|win|Enzo',
];

describe('toTimeline', () => {
    const events = toTimeline(TURN);

    it('turns each line that shows something into an event, with its line index', () => {
        expect(events.map((e) => e.type)).toEqual([
            'switch', 'switch', 'turn', 'move', 'effect', 'hp', 'faint', 'move', 'effect', 'hp', 'end',
        ]);
        expect(events.find((e) => e.type === 'faint')).toMatchObject({ side: 'p2', species: 'Spiritomb', lineIndex: 6 });
    });

    it('names the species behind a nickname, and reads HP as a percentage', () => {
        const move = events.find((e) => e.type === 'move');
        expect(move).toMatchObject({ side: 'p1', species: 'Pelipper', move: 'Hurricane', targetSide: 'p2', still: false });
        expect(events[0]).toMatchObject({ type: 'switch', species: 'Pelipper', hpPct: 100 });
        expect(events.find((e) => e.type === 'hp' && e.side === 'p1')).toMatchObject({ hpPct: 87.5, from: 'item: Life Orb' });
    });

    it('marks moves played without animation, and skips weather upkeep', () => {
        expect(events.filter((e) => e.type === 'move')[1].still).toBe(true);
        expect(events.some((e) => e.type === 'weather')).toBe(false);
    });

    it('emits only from a line onward, still knowing earlier nicknames', () => {
        const later = toTimeline(TURN, { from: 3 });
        expect(later[0]).toMatchObject({ type: 'move', species: 'Pelipper' });
    });
});

describe('withDialogue', () => {
    it('places a line after every event of the line it follows', () => {
        const events = toTimeline(TURN.slice(0, 7));
        const merged = withDialogue(events, [{ key: 'challenge.cynthia.firstLoss', lineIndex: 6, params: { species: 'Spiritomb' } }]);
        const at = merged.findIndex((e) => e.type === 'dialogue');
        expect(merged[at - 1].type).toBe('faint');
        expect(merged[at]).toMatchObject({ key: 'challenge.cynthia.firstLoss', params: { species: 'Spiritomb' } });
    });
});

describe('playback reducer', () => {
    it('walks the queue, revealing lines as each event plays, then catches up to the tail', () => {
        const events = toTimeline(TURN, { from: 3 });
        let state = initialPlayback(3);
        expect(isPlaying(state)).toBe(false);
        state = playbackReducer(state, { type: 'enqueue', events, tail: TURN.length });
        expect(isPlaying(state)).toBe(true);
        state = playbackReducer(state, { type: 'next' });
        expect(state.current.type).toBe('move');
        expect(state.shown).toBe(4); // the move line, not yet its damage
        while (state.queue.length) state = playbackReducer(state, { type: 'next' });
        state = playbackReducer(state, { type: 'next' });
        expect(state.current).toBe(null);
        expect(state.shown).toBe(TURN.length);
    });

    it('starts at line 0 behind an intro, and never moves backwards', () => {
        let state = initialPlayback(5, [{ type: 'intro', lineIndex: -1 }]);
        expect(state.shown).toBe(0);
        state = playbackReducer(state, { type: 'next' });
        expect(state.current.type).toBe('intro');
        expect(state.shown).toBe(0);
    });
});

describe('timing', () => {
    it('holds text longer than a silent bar drain, faster at 2× and with reduced motion', () => {
        const move = { type: 'move' };
        expect(durationOf(move)).toBeGreaterThan(durationOf({ type: 'hp' }));
        expect(durationOf(move, { fast: true })).toBeLessThan(durationOf(move));
        expect(durationOf(move, { reducedMotion: true })).toBeLessThan(durationOf(move));
        // Text reads at TEXT_PACE; a bar draining with no text keeps its own pace.
        expect(durationOf(move)).toBe(Math.round(650 * TEXT_PACE));
        expect(durationOf({ type: 'hp' })).toBe(550);
        expect(isSilent({ type: 'turn' })).toBe(true);
        expect(isSilent({ type: 'hp', from: 'item: Leftovers' })).toBe(false);
    });
});

describe('toTimeline: Transform', () => {
    it('says what the Pokémon became, by species', () => {
        const events = toTimeline([
            '|switch|p1a: Big Fish|Milotic, L50, F|202/202',
            '|switch|p2a: Ditto|Ditto, L50|100/100',
            '|-transform|p2a: Ditto|p1a: Big Fish|[from] ability: Imposter',
        ]);
        expect(events.at(-1)).toMatchObject({ type: 'transform', side: 'p2', species: 'Ditto', into: 'Milotic', lineIndex: 2 });
        expect(isSilent(events.at(-1))).toBe(false);
    });
});

describe('toBeats: one beat per hit', () => {
    it('folds the effectiveness into the hit that follows it', () => {
        const beats = toBeats(toTimeline(TURN));
        expect(beats.map((e) => e.type)).toEqual([
            'switch', 'switch', 'turn', 'move', 'hp', 'faint', 'move', 'effect', 'hp', 'end',
        ]);
        const hit = beats[4];
        expect(hit).toMatchObject({ side: 'p2', species: 'Spiritomb', hpPct: 0, effects: ['supereffective'], lineIndex: 5 });
        expect(effectOf(hit)).toBe('supereffective');
        expect(isHardHit(hit)).toBe(true);
        // An immunity is not a hit: it keeps its own moment.
        expect(beats[7]).toMatchObject({ type: 'effect', kind: 'immune' });
        // The record itself is untouched.
        expect(toTimeline(TURN).some((e) => e.type === 'effect' && e.kind === 'supereffective')).toBe(true);
    });

    it("keeps a champion's line about the hit until the hit has played", () => {
        const events = withDialogue(toTimeline(TURN), [{ key: 'challenge.cynthia.superEffective', lineIndex: 4 }]);
        const order = toBeats(events).map((e) => (e.type === 'dialogue' ? 'dialogue' : e.type));
        expect(order.slice(3, 6)).toEqual(['move', 'hp', 'dialogue']);
    });

    it('lets an effect no hit claims (a Substitute took it) play on its own', () => {
        const lines = [
            '|switch|p1a: Pelly|Pelipper, L50, M|160/160',
            '|switch|p2a: Spiritomb|Spiritomb, L50, F|100/100',
            '|move|p1a: Pelly|Hurricane|p2a: Spiritomb',
            '|-crit|p2a: Spiritomb',
            '|-activate|p2a: Spiritomb|Substitute|[damage]',
            '|turn|2',
        ];
        expect(toBeats(toTimeline(lines)).map((e) => e.type)).toEqual(['switch', 'switch', 'move', 'effect', 'turn']);
    });

    it('pairs a spread move\'s effects with each target', () => {
        const lines = [
            '|switch|p2a: Spiritomb|Spiritomb, L50, F|100/100',
            '|switch|p2b: Togekiss|Togekiss, L50, F|100/100',
            '|switch|p1a: Chomp|Garchomp, L50, M|180/180',
            '|move|p1a: Chomp|Rock Slide|p2a: Spiritomb|[spread] p2a,p2b',
            '|-supereffective|p2b: Togekiss',
            '|-resisted|p2a: Spiritomb',
            '|-damage|p2a: Spiritomb|80/100',
            '|-damage|p2b: Togekiss|40/100',
        ];
        const hits = toBeats(toTimeline(lines)).filter((e) => e.type === 'hp');
        expect(hits.map((h) => [h.species, h.effects])).toEqual([['Spiritomb', ['resisted']], ['Togekiss', ['supereffective']]]);
    });

    it('plays a super-effective hit in about 1.4 s instead of 2.2 s, and 3× faster held', () => {
        const beats = toBeats(toTimeline(TURN));
        const moveAndHit = durationOf(beats[3]) + durationOf(beats[4]);
        expect(moveAndHit).toBeLessThanOrEqual(1400);
        expect(isSilent(beats[4])).toBe(false);
        expect(durationOf(beats[4])).toBeGreaterThanOrEqual(550); // the bar still has time to drain
        expect(durationOf(beats[3], { rush: true })).toBe(Math.round(durationOf(beats[3]) / RUSH));
        // A plain hit stays a silent drain.
        expect(isSilent({ type: 'hp', strike: { move: 'Tackle' } })).toBe(true);
    });
});
