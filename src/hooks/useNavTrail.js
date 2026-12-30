import { useCallback, useLayoutEffect } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { backStep, normalizeTrail, pathnameOf, resumeTarget, visit, withOffset } from '../utils/navTrail';

const TRAIL_KEY = 'ptb:navTrail';
// How long a restored offset is defended while the page settles: it may still be
// short of it (data landing), or shrink and grow again as its cards load.
const RESTORE_WINDOW_MS = 4000;

const readStored = () => {
    try { return normalizeTrail(JSON.parse(window.sessionStorage.getItem(TRAIL_KEY) || 'null')); } catch { return {}; }
};

// A page load with no router state is a new visit (a typed address, a link from
// outside): it starts its own trail instead of inheriting the last one's offsets.
// A reload, or Back from another site, brings the state along. Read here, at
// import, before the router stamps the entry.
let trail = typeof window === 'undefined' || window.history.state?.idx == null ? {} : readStored();
// The last look of each page by pathname, for the menu ("where I left it").
const places = {};
let current = null;
// The restore in progress, if any. While it runs, scroll events are the page
// settling, not the trainer: they must not overwrite the offset being restored.
let cancelRestore = null;
// The page a menu entry is on its way to: it resumes instead of starting over.
let resuming = null;

const persist = () => {
    try { window.sessionStorage.setItem(TRAIL_KEY, JSON.stringify(trail)); } catch { /* blocked storage: memory still serves this page load */ }
};
// Signing out erases Web Storage and reloads (utils/sessionWipe.js): a trail
// that is no longer there was erased on purpose and is not written back.
const persistOnLeave = () => {
    try { if (window.sessionStorage.getItem(TRAIL_KEY) !== null) persist(); } catch { /* blocked storage */ }
};
const historyIndex = () => window.history.state?.idx ?? 0;
const appScroller = () => document.querySelector('.app-shell__content');
const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function remember(y) {
    if (!current) return;
    trail = withOffset(trail, current.index, y);
    places[pathnameOf(current.path)] = { path: current.path, y };
}

function settle(el, target) {
    cancelRestore?.();
    el.scrollTop = target;
    if (target <= 0) return;

    // Let go the moment the trainer touches the page.
    const page = el.querySelector('.app-shell__page-frame') || el.firstElementChild;
    const intents = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    let timer = 0;
    let observer = null;
    const stop = () => {
        observer?.disconnect();
        window.clearTimeout(timer);
        intents.forEach((type) => window.removeEventListener(type, stop, true));
        cancelRestore = null;
    };
    observer = new ResizeObserver(() => { el.scrollTop = target; });
    timer = window.setTimeout(stop, RESTORE_WINDOW_MS);
    intents.forEach((type) => window.addEventListener(type, stop, { capture: true, passive: true }));
    cancelRestore = stop;
    if (page) observer.observe(page);
}

// A new page starts with the focus on it, named by <main>'s aria-label, instead
// of on the menu entry that opened it. A dialog on screen keeps its focus.
function focusPage() {
    if (document.querySelector('[aria-modal="true"]')) return;
    document.getElementById('conteudo')?.focus({ preventScroll: true });
}

/**
 * Records every committed navigation and puts the shell's one scroller where
 * the new entry belongs: a page just opened starts at the top, a page returned
 * to is where it was left. A change of query on the same page moves nothing.
 *
 * Mounted once (`components/ScrollKeeper.jsx`), *before* the routes: layout
 * effects run in tree order, so a list with its own memory
 * (`useScrollRestoration`) still has the last word.
 */
export function useTrailKeeper() {
    const location = useLocation();
    const action = useNavigationType();

    useLayoutEffect(() => {
        // Two quick Backs: the browser is already on a later entry than the one
        // being committed. That one commits next; this would misfile the page.
        const state = window.history.state;
        if (state?.key && state.key !== location.key) return;

        const el = appScroller();
        const index = historyIndex();
        const path = location.pathname + location.search;
        const arriving = !current;
        const samePage = Boolean(current) && pathnameOf(current.path) === location.pathname;

        trail = visit(trail, { index, path, action });
        current = { index, path };
        persist();
        if (!el) return;

        if (action === 'POP') settle(el, trail[index].y);
        else if (resuming === location.pathname) settle(el, places[location.pathname]?.y || 0);
        else if (!samePage) settle(el, 0);
        resuming = null;
        remember(cancelRestore ? trail[index].y || el.scrollTop : el.scrollTop);
        // Stepping sideways (REPLACE) keeps the focus on the arrow being pressed.
        if (!arriving && !samePage && action !== 'REPLACE') focusPage();
    }, [location, action]);

    useLayoutEffect(() => {
        const el = appScroller();
        if (!el) return undefined;
        const onScroll = () => { if (!cancelRestore) remember(el.scrollTop); };
        el.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('pagehide', persistOnLeave);
        return () => {
            el.removeEventListener('scroll', onScroll);
            window.removeEventListener('pagehide', persistOnLeave);
        };
    }, []);
}

/** Where Back goes now: `{ steps, path }` or null (utils/navTrail.js). */
export const currentBackStep = (within) => backStep(trail, historyIndex(), within);

/**
 * Opens a menu destination (dock, rail, Mais sheet, hub switcher) the way a
 * tab does: where the trainer left it. On the page itself it goes back to the
 * top, and from the top it drops the filters. Pass the click event for a link:
 * a modified click (new tab, new window) is left to the browser.
 */
export function useMenuNavigate() {
    const navigate = useNavigate();
    const location = useLocation();
    return useCallback((to, event) => {
        if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0)) return;
        event?.preventDefault?.();
        if (location.pathname === to) {
            const el = appScroller();
            if (el && el.scrollTop > 0) el.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
            else if (location.search) navigate(to, { replace: true });
            return;
        }
        resuming = to;
        navigate(resumeTarget(places, to).path);
    }, [navigate, location.pathname, location.search]);
}

/**
 * A control that names one place ("Batalhas"): the browser's Back when that
 * place is the previous entry, a new entry otherwise.
 */
export function useReturnTo() {
    const navigate = useNavigate();
    return useCallback((to) => {
        const step = currentBackStep();
        if (step && pathnameOf(step.path) === pathnameOf(to)) navigate(step.steps);
        else navigate(to);
    }, [navigate]);
}
