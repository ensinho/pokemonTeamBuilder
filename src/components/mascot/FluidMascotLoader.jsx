import React, { useId, useMemo } from 'react';
import '../../styles/mascot.css';
import '../../styles/mascot-loader-lab.css';
import { useMascotStore } from '../../store/useMascotStore';
import { useAuthStore } from '../../store/useAuthStore';
import { derivePersona } from '../../utils/trainerProfile';
import { LOADER_VIEW, loadingBotMarkup, loadingLineMarkup } from '../../utils/mascot/loadingRig';

const toneOf = (prefs, profile) => {
    if (prefs.tone === 'brand') return null;
    if (prefs.tone === 'persona') return derivePersona(profile)?.tone || null;
    if (prefs.tone === 'shiny') return prefs.shinyFound ? 'shiny' : null;
    return prefs.tone;
};

/**
 * Fluid CSS-composited shadow/ghost mascot loader (proposals: shadowPeek, shadowLurk, ghostPhase).
 * Mounts ONE static SVG whose semantic groups animate purely via GPU-composited
 * CSS transforms/opacity on a single `--mascot-load-duration` master clock.
 */
export function FluidMascotLoader({
    variant = 'shadowPeek',
    form = 'bot',
    size = 'page',
    slowMo = false,
    label,
    tone: toneProp,
    className = '',
}) {
    const id = useId();
    const prefs = useMascotStore((s) => s.prefs);
    const trainerProfile = useAuthStore((s) => s.trainerProfile);
    const tone = toneProp === 'brand' ? null : (toneProp ?? toneOf(prefs, trainerProfile));
    const px = size === 'inline' ? 68 : 104;
    const isBot = form !== 'line';
    const uid = `ml-${id.replace(/[^a-zA-Z0-9]/g, '')}-`;

    const markup = useMemo(
        () => (isBot
            ? loadingBotMarkup(variant, { uid, tone, px })
            : loadingLineMarkup(variant, { uid, tone, px })),
        [isBot, variant, uid, tone, px],
    );

    const classes = [
        'fluid-loader',
        `fluid-loader--${variant}`,
        size === 'inline' && 'fluid-loader--inline',
        slowMo && 'is-slow',
        className,
    ].filter(Boolean).join(' ');

    return (
        <span className={classes} role="status" aria-busy="true">
            <span className={`fluid-loader__figure mascot${variant === 'shadowPeek' ? ' mascot--shadow-peek' : ''}${isBot ? ' mascot--bot' : ''}`} aria-hidden="true">
                <svg
                    className="mascot__svg"
                    viewBox={LOADER_VIEW}
                    xmlns="http://www.w3.org/2000/svg"
                    focusable="false"
                    dangerouslySetInnerHTML={{ __html: markup }}
                />
            </span>
            {label ? <p className="fluid-loader__label">{label}</p> : null}
        </span>
    );
}

export default FluidMascotLoader;
