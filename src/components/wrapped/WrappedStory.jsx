import React, { useCallback, useEffect, useId, useRef, useState } from 'react';

import { Mascot } from '../Mascot';
import { WrappedSlide } from './WrappedSlide';
import { WrappedPoster } from './WrappedPoster';
import { useTranslation } from '../../hooks/useTranslation';
import { track } from '../../services/analytics';
import { typeColors } from '../../constants/types';
import { GHOST_PATH, GHOST_BOX } from '../../utils/brandIntro';
import '../../styles/wrapped.css';

const HOLD_MS = 180;      // a press longer than this pauses instead of turning the page
const SWIPE_CLOSE = 90;   // px down that close the story on a phone
const VOLT_TONE = 'var(--intro-volt)';

const toneOf = (slide) => (slide?.tone && typeColors[slide.tone]) || null;

/**
 * PokemonBuilder Wrapped — the year as a story (utils/wrapped.js decides
 * every slide; this plays them).
 *
 * The player is the platform's: segments at the top fill on their own clock
 * (a CSS animation, so holding to pause is `animation-play-state`), a tap on
 * the right turns the page, on the left goes back, a press holds it, a swipe
 * down (or Escape) closes. Arrows and Space do the same on a keyboard.
 *
 * Three things are carried across the slides instead of re-entering with
 * each one, so the story reads as one scene: the night with the mascot's
 * silhouette (it moves and takes each slide's type colour), the mascot
 * himself (his mood, pose and place change; he plays a one-shot per slide and
 * answers a poke — the playground), and the progress. Each slide's own words
 * enter once, the figure first.
 */
export function WrappedStory({ wrapped, onClose, onFinished }) {
    const { t } = useTranslation();
    const titleId = useId();
    const slides = wrapped.slides;
    const [index, setIndex] = useState(0);
    const [dir, setDir] = useState(1);
    const [held, setHeld] = useState(false);
    const [hidden, setHidden] = useState(false);
    const [pokes, setPokes] = useState(0);
    const rootRef = useRef(null);
    const press = useRef(null);
    const slide = slides[index];
    const last = index === slides.length - 1;
    const paused = held || hidden;

    const go = useCallback((step) => {
        setIndex((i) => {
            const next = Math.max(0, Math.min(slides.length - 1, i + step));
            if (next !== i) setDir(step > 0 ? 1 : -1);
            return next;
        });
        setPokes(0);
    }, [slides.length]);

    useEffect(() => {
        rootRef.current?.focus({ preventScroll: true });
        track('wrapped_open', { slides: slides.length, archetype: wrapped.archetype.id });
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once per story
    }, []);

    useEffect(() => {
        if (last) onFinished?.();
    }, [last, onFinished]);

    // A tab in the background pauses the story; it resumes where it was.
    useEffect(() => {
        const onVis = () => setHidden(document.visibilityState === 'hidden');
        document.addEventListener('visibilitychange', onVis);
        return () => document.removeEventListener('visibilitychange', onVis);
    }, []);

    useEffect(() => {
        const onKey = (e) => {
            if (e.target?.closest?.('input, textarea, select')) return;
            if (e.key === 'Escape') { e.preventDefault(); onClose(); }
            else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
            else if (e.key === ' ' && !e.target?.closest?.('button, a')) { e.preventDefault(); setHeld((h) => !h); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [go, onClose]);

    // ── the stage: tap to turn, hold to pause, swipe down to close ──
    const onPointerDown = (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        if (e.target.closest('button, a, [data-wrapped-keep]')) return;
        const timer = setTimeout(() => setHeld(true), HOLD_MS);
        press.current = { x: e.clientX, y: e.clientY, at: Date.now(), timer, id: e.pointerId };
    };
    const onPointerUp = (e) => {
        const p = press.current;
        press.current = null;
        if (!p || p.id !== e.pointerId) return;
        clearTimeout(p.timer);
        const dy = e.clientY - p.y;
        const dx = e.clientX - p.x;
        if (dy > SWIPE_CLOSE && Math.abs(dy) > Math.abs(dx)) { onClose(); return; }
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) { go(dx < 0 ? 1 : -1); setHeld(false); return; }
        if (Date.now() - p.at >= HOLD_MS) { setHeld(false); return; }
        const rect = rootRef.current.getBoundingClientRect();
        go(e.clientX - rect.left < rect.width * 0.3 ? -1 : 1);
    };
    const onPointerCancel = () => {
        if (press.current) clearTimeout(press.current.timer);
        press.current = null;
        setHeld(false);
    };

    const tone = toneOf(slide);
    const mascotLine = pokes > 0
        ? t(`wrapped.pokes.${(pokes - 1) % 4}`)
        : t(`wrapped.slides.${slide.id}.mascot`, { year: wrapped.year });

    return (
        <div
            ref={rootRef}
            className={`wrapped${paused ? ' is-paused' : ''}`}
            data-slide={slide.id}
            data-dir={dir}
            style={{ '--wr-tone': tone || VOLT_TONE }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-roledescription={t('wrapped.a11y.story')}
            tabIndex={-1}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onContextMenu={(e) => e.preventDefault()}
        >
            {/* The night, carried: the mascot's silhouette, a ring and the dots. */}
            <div className="wrapped__night" aria-hidden="true">
                <svg className="wrapped__ghost" viewBox={`${GHOST_BOX.x} ${GHOST_BOX.y} ${GHOST_BOX.w} ${GHOST_BOX.h}`}>
                    <path d={GHOST_PATH} />
                </svg>
                <span className="wrapped__ring" />
                <span className="wrapped__ring wrapped__ring--small" />
                <span className="wrapped__pool" />
            </div>

            <header className="wrapped__bar">
                <ol className="wrapped__progress" aria-label={t('wrapped.a11y.progress', { n: index + 1, total: slides.length })}>
                    {slides.map((s, i) => (
                        <li key={s.id} className={i < index ? 'is-done' : i === index ? 'is-now' : ''}>
                            {i === index && Number.isFinite(s.ms) && (
                                <i
                                    key={`${s.id}-${index}`}
                                    style={{ animationDuration: `${s.ms}ms` }}
                                    onAnimationEnd={() => go(1)}
                                />
                            )}
                        </li>
                    ))}
                </ol>
                <div className="wrapped__chrome">
                    <span className="wrapped__brand">
                        <span className="wrapped__brand-name">{t('wrapped.brand')}</span>
                        <span className="wrapped__brand-year">{wrapped.year}</span>
                    </span>
                    <span className="wrapped__chrome-actions">
                        <button
                            type="button"
                            className="wrapped__icon-btn"
                            onClick={() => setHeld((h) => !h)}
                            aria-label={paused ? t('wrapped.a11y.play') : t('wrapped.a11y.pause')}
                            aria-pressed={paused}
                        >
                            {paused ? <PlayGlyph /> : <PauseGlyph />}
                        </button>
                        <button type="button" className="wrapped__icon-btn" onClick={onClose} aria-label={t('wrapped.a11y.close')}>
                            <CloseGlyph />
                        </button>
                    </span>
                </div>
            </header>

            <div className="wrapped__stage">
                <div className="wrapped__slide" key={slide.id}>
                    {slide.id === 'summary'
                        ? <WrappedPoster wrapped={wrapped} titleId={titleId} onReplay={() => { setDir(-1); setIndex(0); }} />
                        : <WrappedSlide slide={slide} wrapped={wrapped} titleId={titleId} />}
                </div>

                {/* He stays: one mascot for the whole story, walking to each slide's place. */}
                <div
                    className="wrapped__mascot"
                    data-wrapped-keep
                    onPointerUp={() => setPokes((n) => n + 1)}
                >
                    <p className="wrapped__speech" key={`${slide.id}-${pokes}`} aria-live="polite">{mascotLine}</p>
                    <Mascot
                        size="fill"
                        mood={slide.mood}
                        pose={slide.pose}
                        play={slide.play}
                        playKey={`${index}-${slide.id}`}
                        playground
                        stage
                        label={t('wrapped.a11y.mascot')}
                    />
                </div>
            </div>

            {/* Desktop: the turns as buttons at the edges. On a phone the halves of the screen are the buttons. */}
            <button type="button" className="wrapped__nav wrapped__nav--prev" onClick={() => go(-1)} disabled={index === 0} aria-label={t('wrapped.a11y.prev')}>
                <ChevronGlyph flip />
            </button>
            <button type="button" className="wrapped__nav wrapped__nav--next" onClick={() => go(1)} disabled={last} aria-label={t('wrapped.a11y.next')}>
                <ChevronGlyph />
            </button>
            {paused && !hidden && <span className="wrapped__paused" aria-hidden="true">{t('wrapped.paused')}</span>}
        </div>
    );
}

const PauseGlyph = () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
);
const PlayGlyph = () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
);
const CloseGlyph = () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
);
const ChevronGlyph = ({ flip = false }) => (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
        <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export default WrappedStory;
