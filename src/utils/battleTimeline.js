/**
 * Protocol lines → a queue of things to show, one at a time.
 *
 * The battle screen doesn't jump from one turn to the next: it plays the
 * turn — the move, the hit, "It's super effective!", the faint, the switch —
 * each with its line of text and its animation. This file turns the player's
 * log into that queue, and runs the queue as a pure reducer; the hook
 * (`useBattlePlayback`) only adds the timers.
 *
 * Each event remembers the index of the line it came from. While an event is
 * on screen the scene shows the battle as of that line
 * (`readBattleField(lines.slice(0, shown))`), so an HP bar drains exactly when
 * its "-damage" line plays — never before the move that caused it.
 *
 * Pure and DOM-free: tested without a browser.
 */

const SUBJECT = /^(p[12])([a-z]?):\s*(.*)$/;

/** `p2b: Garchomp` → `{ side: 'p2', slot: 'b', nickname: 'Garchomp' }`; `slot` is null on the bench. */
const parseSubject = (text) => {
    const match = SUBJECT.exec(String(text || '').trim());
    return match ? { side: match[1], slot: match[2] || null, nickname: match[3] } : null;
};
/** A position's key: `p1a`, `p2b` (a single battle only ever has `a`). */
const spot = (subject) => `${subject.side}${subject.slot || 'a'}`;

const speciesOf = (details) => String(details || '').split(',')[0].trim();

/** `'137/186 par'` → percent; `'0 fnt'` → 0. */
const hpPctOf = (condition) => {
    const text = String(condition || '').trim();
    if (!text || /fnt$/.test(text)) return 0;
    const [current, max] = text.split(' ')[0].split('/').map(Number);
    if (!Number.isFinite(current)) return null;
    return Number.isFinite(max) && max > 0 ? Math.max(0, Math.min(100, (100 * current) / max)) : Math.max(0, Math.min(100, current));
};

const tagValue = (parts, tag) => {
    const part = parts.find((p) => p.startsWith(`[${tag}]`));
    return part ? part.slice(tag.length + 2).trim() : null;
};

/**
 * @param {string[]} lines the player's log
 * @param {{from?: number}} options emit events only for lines at or after `from`
 *   (earlier lines are still read, to know which nickname is which species)
 * @returns {Array<object>} events, each with `type` and `lineIndex`
 */
export const toTimeline = (lines = [], { from = 0 } = {}) => {
    const events = [];
    const names = { p1: new Map(), p2: new Map() };
    // The forme a side's active just changed into (`detailschange` comes right
    // before `-mega`): what the Mega Evolution line names.
    // Keyed by position (`p1a`), so a double battle's two never mix.
    const formes = {};
    // What a position's Pokémon has Transformed into, until it switches out.
    const transformed = {};
    // The move the next direct `-damage` (no `[from]`) belongs to, and whether
    // it landed hard (a critical hit, super effective): the scene's flare
    // takes its colour and size from it.
    let striking = null;
    // `slot` rides on every event (2026-12-19): the doubles scene animates the
    // one in that position; the singles scene reads `side` alone, as before.
    const actor = (subject) => (subject ? {
        side: subject.side,
        slot: subject.slot || 'a',
        species: names[subject.side].get(subject.nickname) || subject.nickname,
    } : null);

    lines.forEach((line, index) => {
        if (!line.startsWith('|')) return;
        const parts = line.split('|');
        const tag = parts[1];
        const emit = (event) => { if (index >= from) events.push({ ...event, lineIndex: index }); };

        switch (tag) {
            case 'switch':
            case 'drag':
            case 'replace': {
                const subject = parseSubject(parts[2]);
                if (!subject) break;
                const species = speciesOf(parts[3]);
                names[subject.side].set(subject.nickname, species);
                transformed[spot(subject)] = null;
                emit({ type: 'switch', side: subject.side, slot: subject.slot || 'a', species, hpPct: hpPctOf(parts[4]), drag: tag === 'drag' });
                break;
            }
            case 'move': {
                const who = actor(parseSubject(parts[2]));
                if (!who) break;
                const target = parseSubject(parts[4]);
                striking = { move: parts[3], hard: false };
                emit({
                    type: 'move',
                    ...who,
                    move: parts[3],
                    targetSide: target?.side || (who.side === 'p1' ? 'p2' : 'p1'),
                    targetSlot: target?.slot || 'a',
                    // A spread move (`[spread] p2a,p2b`) hits every position it lists.
                    spread: parts.some((part) => part.startsWith('[spread]')),
                    // `[still]`: the move happens without its animation (a
                    // charge turn, a called move); `[miss]`: it whiffs.
                    still: parts.includes('[still]'),
                    miss: parts.includes('[miss]'),
                });
                break;
            }
            case '-damage':
            case '-heal':
            case '-sethp': {
                const who = actor(parseSubject(parts[2]));
                if (!who) break;
                const from = tagValue(parts, 'from');
                const strike = tag === '-damage' && !from && striking ? { ...striking } : null;
                emit({ type: 'hp', ...who, hpPct: hpPctOf(parts[3]), heal: tag === '-heal', from, strike });
                break;
            }
            case 'detailschange':
            case '-formechange': {
                const subject = parseSubject(parts[2]);
                if (subject) formes[spot(subject)] = speciesOf(parts[3]);
                break;
            }
            case '-mega': {
                // `|-mega|p1a: Charizard|Charizard|Charizardite X`
                const who = actor(parseSubject(parts[2]));
                if (who) emit({ type: 'mega', ...who, mega: formes[`${who.side}${who.slot}`] || who.species, item: parts[4] || null });
                break;
            }
            case '-transform': {
                // `|-transform|p2a: Ditto|p1a: Iron Hands|[from] ability: Imposter`
                const who = actor(parseSubject(parts[2]));
                const into = actor(parseSubject(parts[3]));
                const intoKey = into && `${into.side}${into.slot}`;
                if (who) emit({ type: 'transform', ...who, into: into ? (transformed[intoKey] || into.species) : null });
                if (who && into) transformed[`${who.side}${who.slot}`] = transformed[intoKey] || into.species;
                break;
            }
            case '-terastallize': {
                // `|-terastallize|p1a: Garchomp|Fire` (2026-11-09).
                const who = actor(parseSubject(parts[2]));
                if (who) emit({ type: 'tera', ...who, teraType: parts[3] || null });
                break;
            }
            case '-zpower': {
                // `|-zpower|p1a: Pikachu` — the Z-Move itself is the next `move` line.
                const who = actor(parseSubject(parts[2]));
                if (who) emit({ type: 'zpower', ...who });
                break;
            }
            case '-supereffective':
            case '-resisted':
            case '-crit':
            case '-immune':
            case '-miss':
            case '-fail': {
                const who = actor(parseSubject(parts[2]));
                if ((tag === '-crit' || tag === '-supereffective') && striking) striking.hard = true;
                emit({ type: 'effect', kind: tag.slice(1), ...(who || { side: null, slot: null, species: null }) });
                break;
            }
            case 'faint': {
                const who = actor(parseSubject(parts[2]));
                if (who) emit({ type: 'faint', ...who });
                break;
            }
            case '-status': {
                const who = actor(parseSubject(parts[2]));
                if (who) emit({ type: 'status', ...who, status: parts[3] });
                break;
            }
            case '-curestatus': {
                const who = actor(parseSubject(parts[2]));
                if (who) emit({ type: 'cure', ...who, status: parts[3] });
                break;
            }
            case '-boost':
            case '-unboost': {
                const who = actor(parseSubject(parts[2]));
                const amount = Number(parts[4]) || 0;
                if (who && amount) emit({ type: 'stat', ...who, stat: parts[3], amount: tag === '-boost' ? amount : -amount });
                break;
            }
            case '-weather': {
                const weather = parts[2];
                // `[upkeep]` repeats every turn the weather holds: shown once, at the start.
                if (weather && !parts.includes('[upkeep]')) emit({ type: 'weather', weather });
                break;
            }
            case 'cant': {
                const who = actor(parseSubject(parts[2]));
                if (who) emit({ type: 'cant', ...who, reason: parts[3] || '' });
                break;
            }
            case '-ability': {
                const who = actor(parseSubject(parts[2]));
                if (who) emit({ type: 'ability', ...who, ability: parts[3] });
                break;
            }
            case '-enditem': {
                const who = actor(parseSubject(parts[2]));
                if (who && !parts.includes('[silent]')) emit({ type: 'item', ...who, item: parts[3], consumed: parts.includes('[eat]') });
                break;
            }
            case 'upkeep':
                striking = null;
                break;
            case 'turn':
                striking = null;
                emit({ type: 'turn', turn: Number(parts[2]) || 0 });
                break;
            case 'win':
                emit({ type: 'end', winner: parts[2] });
                break;
            default:
                break;
        }
    });
    return events;
};

/**
 * Merge Cynthia's lines (the API's `events`, placed after a line index) into
 * the queue. A line spoken "after line N" plays after every event from N.
 */
export const withDialogue = (events, dialogue = []) => {
    if (!dialogue.length) return events;
    const tagged = [
        ...events.map((event, order) => ({ event, key: event.lineIndex, order })),
        ...dialogue.map((d, order) => ({ event: { type: 'dialogue', key: d.key, params: d.params || {}, lineIndex: d.lineIndex }, key: d.lineIndex + 0.5, order })),
    ];
    return tagged.sort((a, b) => a.key - b.key || a.order - b.order).map((entry) => entry.event);
};

/* ── Beats (2026-12-19, F2) ──────────────────────────────────────────────
   A hit used to play as three moments — the move, "It's super effective!",
   then the bar draining in silence — about 2.2 s. The log puts the
   effectiveness before the damage (`move` → `-supereffective` → `-damage`), so
   playback folds it into the hit that follows: the bar drains while the line
   says how hard it landed. One beat, ~1.4 s. `toTimeline` stays the faithful
   record (the comic strip and the share card read it); only playback beats. */

const FOLDED = new Set(['supereffective', 'resisted', 'crit']);
const isDirectHit = (event) => event.type === 'hp' && !event.from && !event.heal && Boolean(event.strike);
const targetKey = (event) => `${event.side}|${event.species}`;

/**
 * Fold each crit / super effective / resisted into the direct hit on the same
 * target that follows it (`effects` on the `hp` event, in log order). A spread
 * move's effects wait per target. One that no hit claims — a Substitute or a
 * Disguise took it — plays on its own, where it was.
 *
 * Runs after `withDialogue`: a champion's line anchored to the effect ("after
 * the -supereffective line") waits for the hit, so the reaction still follows
 * the blow.
 */
export const toBeats = (events = []) => {
    const out = [];
    let waiting = [];
    let held = [];
    const flush = () => {
        out.push(...waiting, ...held);
        waiting = [];
        held = [];
    };
    for (const event of events) {
        if (event.type === 'effect' && FOLDED.has(event.kind) && event.side) {
            waiting.push(event);
            continue;
        }
        if (event.type === 'dialogue' && waiting.length) {
            held.push(event);
            continue;
        }
        if (isDirectHit(event) && waiting.length) {
            const key = targetKey(event);
            const mine = waiting.filter((e) => targetKey(e) === key);
            if (mine.length) {
                waiting = waiting.filter((e) => targetKey(e) !== key);
                out.push({ ...event, effects: mine.map((e) => e.kind) });
                if (!waiting.length) {
                    out.push(...held);
                    held = [];
                }
                continue;
            }
        }
        if (!isDirectHit(event)) flush();
        out.push(event);
    }
    flush();
    return out;
};

/**
 * The effect a moment carries: an `effect` event's own kind, or the one a
 * folded hit says out loud (super effective over a crit over resisted).
 */
export const effectOf = (event) => {
    if (!event) return null;
    if (event.type === 'effect') return event.kind;
    if (event.type !== 'hp' || !event.effects?.length) return null;
    return ['supereffective', 'crit', 'resisted'].find((kind) => event.effects.includes(kind)) || null;
};

/** A critical or super-effective landing: the flash, the heavy sound, his face. */
export const isHardHit = (event) => {
    if (event?.type === 'effect') return event.kind === 'supereffective' || event.kind === 'crit';
    return Boolean(event?.type === 'hp' && event.effects?.some((kind) => kind === 'supereffective' || kind === 'crit'));
};

/**
 * How unhurried the text reads: scales the typewriter (`DsTextBox`) and the
 * time a line holds the screen together, so a slower line still finishes
 * typing before it moves on. Animations with no text keep their own pace.
 */
export const TEXT_PACE = 1.1;

/** How long an event holds the screen, in ms at normal speed. */
const BASE_MS = {
    intro: 1500,
    switch: 1000,
    // Long enough for "The opposing Garchomp used Earthquake!" to type out (14 ms × TEXT_PACE a letter).
    move: 650,
    hp: 650,
    effect: 750,
    faint: 1000,
    status: 850,
    cure: 700,
    stat: 750,
    weather: 850,
    cant: 800,
    ability: 750,
    item: 700,
    dialogue: 1900,
    mega: 2200,
    transform: 1500,
    end: 1400,
    turn: 0,
};

/** A hit with its effectiveness folded in: the bar drains under the line. */
const HIT_WITH_LINE_MS = 600;
/** Holding the screen (`rush`) plays at this speed. */
export const RUSH = 3;

/** Events that never show text and never hold the screen. */
export const isSilent = (event) => event.type === 'turn'
    || (event.type === 'hp' && !event.from && !event.effects?.length)
    || (event.type === 'effect' && event.kind === 'fail');

/**
 * @param {{fast?: boolean, reducedMotion?: boolean, rush?: boolean}} options
 *   `fast` is the 2× setting; `rush` a finger held on the screen (3×).
 */
export const durationOf = (event, { fast = false, reducedMotion = false, rush = false } = {}) => {
    const base = BASE_MS[event.type] ?? 700;
    // A silent HP change still needs time for the bar to drain.
    let ms = base;
    if (event.type === 'hp' && !event.from) ms = event.effects?.length ? HIT_WITH_LINE_MS : 550;
    const pace = isSilent(event) ? 1 : TEXT_PACE;
    const speed = rush ? 1 / RUSH : fast ? 0.5 : 1;
    return Math.round(ms * pace * speed * (reducedMotion ? 0.7 : 1));
};

/* ── The playback reducer ────────────────────────────────────────────────
   state = { queue, current, shown, tail }
     queue    events not played yet
     current  the event on screen (null when idle)
     shown    how many log lines the scene shows
     tail     how many lines exist — `shown` reaches it when the queue drains */

export const initialPlayback = (lineCount, introEvents = []) => ({
    queue: introEvents,
    current: null,
    shown: introEvents.length ? 0 : lineCount,
    tail: lineCount,
});

export const playbackReducer = (state, action) => {
    switch (action.type) {
        case 'enqueue':
            return { ...state, queue: [...state.queue, ...action.events], tail: action.tail };
        case 'next': {
            if (!state.queue.length) return { ...state, current: null, shown: state.tail };
            const [current, ...queue] = state.queue;
            const shown = current.lineIndex >= 0 ? Math.max(state.shown, current.lineIndex + 1) : state.shown;
            return { ...state, current, queue, shown };
        }
        case 'reset':
            return initialPlayback(action.tail);
        default:
            return state;
    }
};

export const isPlaying = (state) => Boolean(state.current) || state.queue.length > 0;
