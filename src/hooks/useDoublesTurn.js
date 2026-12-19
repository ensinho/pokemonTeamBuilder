import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { play } from '../utils/challengeSfx';
import {
    autoTarget, nextSlot, slotRequest, targetOptions, turnChoice, turnLabel, withTarget,
} from '../utils/doublesTurn';

/**
 * A double battle's turn on the battle screen (2026-12-19, F3): the menus the
 * single battle already has, once per position, with a target step between.
 *
 *   [① move] → (target? only when there is a choice) → [② move] → (target?) → sent
 *
 * Two to four taps a turn. The menus get `request` — the position choosing
 * now, shaped like a single battle's ask — and `choose` in place of the
 * stage's `onChoose`; the picks add up to one line for the sim
 * (`doublesTurn.turnChoice`). `undo` takes the last pick back ("B" on the
 * second position's menu). In a single battle every call passes straight
 * through: `doubles` is false and `request` is the stage's own.
 *
 * The rules (targets, passes, one Mega a battle) are `utils/doublesTurn.js`'s.
 */
export function useDoublesTurn({ request, field, enabled, onChoose }) {
    const doubles = Boolean(request?.doubles);
    const [picks, setPicks] = useState([]);
    // A move waiting for its target: `{ index, choice, label, move, options, focus }`.
    const [aiming, setAiming] = useState(null);

    // A new ask from the sim starts the turn over.
    useEffect(() => {
        setPicks([]);
        setAiming(null);
    }, [request]);

    const index = doubles ? nextSlot(request, picks) : 0;
    // The turn handed back — sent, then refused (a network error) — starts
    // over. Read on the edge, never on `index === -1`: the send and the store's
    // `pending` land a frame apart, and that frame must not wipe the picks.
    const wasEnabled = useRef(enabled);
    useEffect(() => {
        if (enabled && !wasEnabled.current) setPicks([]);
        wasEnabled.current = enabled;
    }, [enabled]);

    const current = useMemo(
        () => (doubles && index >= 0 ? slotRequest(request, index, picks) : request),
        [doubles, request, index, picks],
    );

    const commit = useCallback((pick) => {
        const next = [...picks];
        next[index] = pick;
        setPicks(next);
        if (nextSlot(request, next) === -1) onChoose(turnChoice(request, next), turnLabel(next));
    }, [picks, index, request, onChoose]);

    const choose = useCallback((choice, label) => {
        if (!doubles) {
            onChoose(choice, label);
            return;
        }
        const moveSlot = /^move (\d)/.exec(choice);
        const move = moveSlot ? current.moves?.[Number(moveSlot[1]) - 1] : null;
        const options = targetOptions(move, index, field);
        if (!options.length) {
            commit({ choice, label });
            return;
        }
        const auto = autoTarget(options);
        if (auto != null) {
            const at = options.find((option) => option.loc === auto);
            commit({ choice: withTarget(choice, auto), label: at?.mon ? `${label} → ${at.mon.species}` : label });
            return;
        }
        // The foe in front first: the move's most likely aim, one A away.
        setAiming({ index, choice, label, move, options, focus: Math.max(0, options.findIndex((option) => option.live)) });
    }, [doubles, onChoose, current, index, field, commit]);

    const aim = useCallback((loc) => {
        if (!aiming) return;
        const option = aiming.options.find((o) => o.loc === loc);
        if (!option?.live) return;
        play('confirm');
        setAiming(null);
        commit({ choice: withTarget(aiming.choice, loc), label: `${aiming.label} → ${option.mon.species}` });
    }, [aiming, commit]);

    const cancelAim = useCallback(() => {
        play('cancel');
        setAiming(null);
    }, []);

    const canUndo = doubles && !aiming && picks.some(Boolean);
    const undo = useCallback(() => {
        if (aiming) {
            cancelAim();
            return;
        }
        if (!picks.some(Boolean)) return;
        play('cancel');
        setPicks((prev) => {
            const next = [...prev];
            for (let i = next.length - 1; i >= 0; i -= 1) {
                if (next[i]) {
                    next.length = i;
                    break;
                }
            }
            return next;
        });
    }, [aiming, cancelAim, picks]);

    /** The console's keys while aiming: the arrows walk the live targets, A aims, B goes back. */
    const onAimAction = useCallback((action) => {
        if (!aiming) return false;
        const live = aiming.options.map((option, i) => (option.live ? i : null)).filter((i) => i != null);
        if (action === 'a') aim(aiming.options[aiming.focus]?.loc);
        else if (action === 'b') cancelAim();
        else if (['left', 'right', 'up', 'down'].includes(action) && live.length > 1) {
            const at = Math.max(0, live.indexOf(aiming.focus));
            const step = action === 'left' || action === 'up' ? -1 : 1;
            play('cursor');
            setAiming({ ...aiming, focus: live[(at + step + live.length) % live.length] });
        }
        return true;
    }, [aiming, aim, cancelAim]);

    return {
        doubles,
        /** The position choosing now (0 or 1); -1 once the turn is sent. */
        index,
        /** Every position has chosen: the menus wait for the next ask. */
        sent: doubles && index === -1,
        request: current,
        choose,
        aiming,
        aim,
        cancelAim,
        undo,
        canUndo,
        onAimAction,
    };
}
