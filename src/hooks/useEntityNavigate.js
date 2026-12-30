import { useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toApiSlug } from '../utils/smogonSets';
import { backLabelFor } from '../utils/backNavigation';
import { currentBackStep } from './useNavTrail';

// Deepest breadcrumb we keep. Long chains (mon → item → mon → …) forget the
// oldest hops instead of growing location.state forever.
const MAX_TRAIL = 10;

// The chain of URLs that led to the current page, oldest first. Detail links
// stamp it via `linkState` below; legacy single-`from` links read as a
// one-entry trail so old history entries still work.
const readTrail = (location) => {
    const state = location.state || {};
    if (Array.isArray(state.trail)) return state.trail.filter((s) => typeof s === 'string' && s);
    return typeof state.from === 'string' && state.from ? [state.from] : [];
};

/**
 * Navigation to the move/ability/item detail pages from anywhere a name is shown.
 * Accepts either a PokéAPI slug ("fire-punch") or a Showdown display name
 * ("Will-O-Wisp"). Every hop pushes the current URL onto a breadcrumb trail in
 * location.state, so chained detail pages (meta → Pokémon → item) can walk back
 * exactly the way they came — one page at a time. Pass the click event so chips
 * inside clickable cards don't also trigger their parent.
 */
export function useEntityNavigate() {
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.pathname + location.search;

    // Stamp this on any detail-bound <Link state={…}> / navigate(…, { state })
    // so the destination's back button knows the full chain that led there.
    const linkState = useMemo(
        () => ({ trail: [...readTrail(location), from].slice(-MAX_TRAIL) }),
        [location, from],
    );

    const go = useCallback((kind, name, e) => {
        if (e) e.stopPropagation();
        const slug = toApiSlug(name);
        if (!slug) return;
        navigate(`/${kind}/${slug}`, { state: linkState });
    }, [navigate, linkState]);

    return {
        goToMove: useCallback((name, e) => go('moves', name, e), [go]),
        goToAbility: useCallback((name, e) => go('abilities', name, e), [go]),
        goToItem: useCallback((name, e) => go('items', name, e), [go]),
        linkState,
        from,
    };
}

/**
 * The app-wide back button: the browser's own Back, with the name of the place
 * it lands on (hooks/useNavTrail.js). It used to *push* the previous page, so
 * the browser's Back then reopened the page just left. With nothing of this
 * visit behind it (a shared link, a search result) it opens `fallback` in
 * place, so the button never dead-ends or leaves the app; `fallbackLabel`
 * names that list. `within` is a run of pages that count as one place
 * (utils/navTrail.js, `backStep`).
 */
export function useSmartBack(fallback, pt = false, fallbackLabel = '', { within = '' } = {}) {
    const navigate = useNavigate();
    // Subscribes to the location: the step is read again when it changes.
    useLocation();
    const step = currentBackStep(within);

    const goBack = useCallback(() => {
        const target = currentBackStep(within);
        if (target) navigate(target.steps);
        else navigate(fallback, { replace: true });
    }, [navigate, fallback, within]);

    return { goBack, backLabel: backLabelFor(step?.path, pt, step ? '' : fallbackLabel) };
}
