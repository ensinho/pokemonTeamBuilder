import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/** How long a press must last before it counts as a hold (a tap is shorter). */
export const HOLD_MS = 220;

/**
 * A finger held on the battle plays it faster (2026-12-19, F2): `rush` turns
 * on after `HOLD_MS` and off when the finger lifts. A tap stays a tap — it
 * finishes the line, then moves on — and the click that ends a hold is
 * swallowed, so lifting the finger never skips a line as well.
 *
 * `bind` goes on the element that is held (the battle scene). The long-press
 * menu is kept away only while the battle plays.
 *
 * `enabledRef` is read when a press starts: true while the battle is playing
 * (it comes from the playback that `held` speeds up, so it can't be a prop).
 *
 * @param {{current: boolean}} enabledRef
 * @returns {{held: boolean, bind: object}}
 */
export function useHoldToRush(enabledRef) {
    const [held, setHeld] = useState(false);
    const timer = useRef(0);
    const holding = useRef(false);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    const release = useCallback(() => {
        window.clearTimeout(timer.current);
        setHeld(false);
    }, []);

    const bind = useMemo(() => ({
        onPointerDown: (event) => {
            if (!enabledRef.current || event.button > 0) return;
            holding.current = false;
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => {
                holding.current = true;
                setHeld(true);
            }, HOLD_MS);
        },
        onPointerUp: release,
        onPointerCancel: release,
        onPointerLeave: release,
        onClickCapture: (event) => {
            if (!holding.current) return;
            holding.current = false;
            event.stopPropagation();
            event.preventDefault();
        },
        onContextMenu: (event) => {
            if (enabledRef.current) event.preventDefault();
        },
    }), [enabledRef, release]);

    return { held, bind };
}
