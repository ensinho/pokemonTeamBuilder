import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import '../styles/mascot.css';
import { PokeballIcon } from './icons';
import { useMascotStore } from '../store/useMascotStore';
import { useAuthStore } from '../store/useAuthStore';
import { derivePersona } from '../utils/trainerProfile';
import { ICON_INNER } from '../utils/mascot/icon';
import { LOADER_SCENES, VIEWS } from '../utils/mascot/constants';
import { PATIENCE_STEPS } from '../utils/mascot/assistant';
import { useMascotBot, useMascotEngine } from './mascot/useMascotEngine';
import { useTranslation } from '../hooks/useTranslation';

const SHADOW_PEEK_VIEW = '-520 -580 1040 1040';

const toneOf = (prefs, profile) => {
    if (prefs.tone === 'brand') return null;
    if (prefs.tone === 'persona') return derivePersona(profile)?.tone || null;
    if (prefs.tone === 'shiny') return prefs.shinyFound ? 'shiny' : null;
    return prefs.tone;
};

/**
 * The default screen/region mascot loader ("Olhos na Sombra", 2026-11-25):
 * dives into a dimensional shadow dome where glowing white eyes look left,
 * blink and look right before popping back out — 100% GPU-composited CSS on
 * one master clock (`mascot.css` `.mascot--shadow-peek`).
 *
 * Loads the line rig and 3D bot lazily (just like `<Mascot>`), showing the
 * static icon until the chunk lands so the boot path stays lean.
 */
function ShadowPeekMascot({ size = 'md', className = '' }) {
    const engine = useMascotEngine();
    const prefs = useMascotStore((s) => s.prefs);
    const isBot = prefs.form !== 'line';
    const botMod = useMascotBot(isBot);
    const trainerProfile = useAuthStore((s) => s.trainerProfile);
    const tone = toneOf(prefs, trainerProfile);
    const svgRef = useRef(null);
    const id = useId();
    const uid = `ml-${id.replace(/[^a-zA-Z0-9]/g, '')}-`;
    const px = size === 'lg' ? 136 : 108;
    const ready = Boolean(engine) && (!isBot || Boolean(botMod));

    useLayoutEffect(() => {
        const svg = svgRef.current;
        if (!svg) return;
        if (!ready) {
            svg.setAttribute('viewBox', VIEWS.head);
            svg.innerHTML = ICON_INNER;
            return;
        }
        svg.setAttribute('viewBox', engine.LOADER_VIEW || SHADOW_PEEK_VIEW);
        svg.innerHTML = botMod
            ? botMod.loadingBotMarkup('shadowPeek', { uid, tone, px })
            : engine.loadingLineMarkup('shadowPeek', { uid, tone, px });
    }, [ready, engine, botMod, uid, tone, px]);

    const classes = [
        'mascot',
        'mascot--shadow-peek',
        botMod && 'mascot--bot',
        className,
    ].filter(Boolean).join(' ');

    return (
        <span className={classes} aria-hidden="true">
            <svg
                ref={svgRef}
                className="mascot__svg"
                viewBox={ready ? SHADOW_PEEK_VIEW : VIEWS.head}
                xmlns="http://www.w3.org/2000/svg"
                focusable="false"
                aria-hidden="true"
            />
        </span>
    );
}

/**
 * The loading state. A wait with a region to itself (`md`, `lg`) gives focus
 * to the mascot ("Olhos na Sombra", 2026-11-25) with the status label, any
 * patience line and optional extra content stacked cleanly below him.
 * A control or a row (`xs`, `sm`) keeps the Poké Ball alone, rocking the way
 * it does after a throw (`interactions.css`).
 *
 * - `size`: 'xs' | 'sm' | 'md' (default) | 'lg'.
 * - `scene` (md, lg): 'capture' (default) | 'battle' | 'pokedex' | 'think' |
 *   'search' (selects the long-wait aside line), or 'ball' to keep the Poké
 *   Ball — inside a game screen (the DS exception) or a solemn moment
 *   (an account being deleted).
 * - `label`: shown cleanly beneath the mascot; without one the status is
 *   announced to screen readers only ("Loading…").
 * - `children`: optional extra elements rendered below the label.
 * - `block`: centre it in a padded block, for a view with nothing else yet.
 */
export function Loader({ size = 'md', label, block = false, scene, className = '', children }) {
    const { t } = useTranslation();
    const text = label || t('common.loading');
    const isScene = (size === 'md' || size === 'lg') && scene !== 'ball';
    const sceneName = LOADER_SCENES[scene] ? scene : 'capture';
    const patience = usePatience(isScene);
    const handoff = useHandoff(isScene);
    const classes = [
        'loader',
        size !== 'md' && `loader--${size}`,
        isScene && 'loader--scene',
        isScene && patience === 2 && 'is-patient',
        handoff && 'is-handoff',
        className,
    ].filter(Boolean).join(' ');

    const hasCopy = Boolean(label) || patience > 0;

    const loader = (
        <span className={classes} role="status">
            {isScene
                ? <ShadowPeekMascot size={size} className="loader__mascot" />
                : <PokeballIcon className="loader__ball" />}
            {hasCopy ? (
                <span className="loader__copy">
                    {label
                        ? <span className="loader__label">{text}</span>
                        : <span className="sr-only">{text}</span>}
                    {patience > 0 && (
                        <span className="loader__aside">{t(patience === 2 ? 'mascot.wait.long' : `mascot.wait.${sceneName}`)}</span>
                    )}
                </span>
            ) : (
                <span className="sr-only">{text}</span>
            )}
            {children ? <span className="loader__extra">{children}</span> : null}
        </span>
    );

    return block ? <div className="loader-block">{loader}</div> : loader;
}

/** 0 at first, 1 once the wait is clearly a wait, 2 when it is long (utils/mascot/assistant.js). */
function usePatience(on) {
    const [stage, setStage] = useState(0);
    useEffect(() => {
        if (!on) return undefined;
        const timers = PATIENCE_STEPS.map((ms, i) => setTimeout(() => setStage(i + 1), ms));
        return () => timers.forEach(clearTimeout);
    }, [on]);
    return on ? stage : 0;
}

// One wait often hands over to the next: the route's chunk, then the view's
// data. A scene that mounts while another is already on screen (or just left
// it) shows at once, so the trainer sees one wait instead of a blank beat
// between two. BEAT is the fade-in delay of `.loader--scene` (interactions.css).
const BEAT = 200;
let active = 0;
let shownFrom = null;
let lastSeen = -Infinity;
const clock = () => performance.now();

function useHandoff(on) {
    const [now] = useState(() => on && ((active > 0 && shownFrom != null && clock() >= shownFrom) || clock() - lastSeen < BEAT));
    useEffect(() => {
        if (!on) return undefined;
        active += 1;
        if (shownFrom == null) shownFrom = clock() + (now ? 0 : BEAT);
        return () => {
            active -= 1;
            if (active > 0) return;
            if (clock() >= shownFrom) lastSeen = clock();
            shownFrom = null;
        };
    }, [on, now]);
    return now;
}
