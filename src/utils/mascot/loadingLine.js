/**
 * Line-only SVG markup for the fluid CSS-composited shadow/ghost mascot loader
 * (2026-11-25). Kept free of bot/open-bot-avatar imports so `mascot/engine.js`
 * can ship it without pulling the 3D volume chunk.
 */
import {
    HEAD_PIVOT,
    FOOT,
    STROKE,
    BARBS,
    SPARKS,
    headPath,
    mascotPieces,
    toneColor,
    f,
} from './rig.js';

/** Generous square-ish framing: room above for the "BU!" pop & float, below for the shadow portal. */
export const LOADER_VIEW = '-520 -580 1040 1040';

/** Brand icon tilt (deg) around HEAD_PIVOT. */
export const LOADER_TILT = 8;

/** Ground shadow axis in rig space. */
export const PORTAL_Y = FOOT + 44;

export const LOADING_VARIANTS = Object.freeze({
    shadowPeek: {
        id: 'shadowPeek',
        durationMs: 2600,
        faces: {
            calm: { eyes: 'happy', mouth: 'smile', blush: 'normal', fangs: true },
            effort: { eyes: 'half', mouth: 'smirk', blush: 'normal', fangs: true },
            joy: { eyes: 'happy', mouth: 'big', blush: 'strong', fangs: true },
        },
    },
    shadowLurk: {
        id: 'shadowLurk',
        durationMs: 2500,
        faces: {
            calm: { eyes: 'happy', mouth: 'smile', blush: 'normal', fangs: true },
            effort: { eyes: 'open', mouth: 'smirk', blush: 'normal', fangs: false },
            joy: { eyes: 'happy', mouth: 'big', blush: 'strong', fangs: true },
        },
    },
    ghostPhase: {
        id: 'ghostPhase',
        durationMs: 2400,
        faces: {
            calm: { eyes: 'happy', mouth: 'smile', blush: 'normal', fangs: true },
            effort: { eyes: 'half', mouth: 'smirk', blush: 'normal', fangs: true },
            joy: { eyes: 'happy', mouth: 'big', blush: 'strong', fangs: true },
        },
    },
});

export function variantOf(name) {
    return LOADING_VARIANTS[name] || LOADING_VARIANTS.shadowPeek;
}

export function strokeFor(px) {
    if (px <= 44) return 1.45;
    if (px <= 64) return 1.18;
    return 1;
}

function toneAttrOf(tone) {
    const c = toneColor(tone);
    return c ? ` style="--m-line:${c};--m-mouth:${c};--m-blush:${c}"` : '';
}

export function faceStack(variant, strokeK) {
    return ['calm', 'effort', 'joy'].map((key) => {
        const pieces = mascotPieces({ ...variant.faces[key], strokeK, sparks: 'none' });
        return `<g class="ml-face ml-face--${key}">${pieces.blush}${pieces.eyes}${pieces.mouth}</g>`;
    }).join('');
}

function shadowPeekLayer() {
    return `<g transform="translate(0 ${PORTAL_Y})"><g class="ml-shadow">`
        + '<ellipse class="ml-shadow-core" cx="0" cy="0" rx="220" ry="32"/>'
        + '<ellipse class="ml-shadow-glow" cx="0" cy="0" rx="196" ry="26"/>'
        + '<g class="ml-shadow-dome">'
        + '<path class="ml-dome-fill" d="M-164 4C-148 -78 -74 -116 0 -116C74 -116 148 -78 164 4C112 22 -112 22 -164 4Z"/>'
        + '<path class="ml-dome-rim" d="M-148 -4C-126 -72 -62 -106 0 -106C62 -106 126 -72 148 -4"/>'
        + '<g class="ml-peek-eyes">'
        + '<path class="ml-peek-eye" d="M-84 -46L-26 -24C-28 -4 -44 6 -62 4C-80 2 -90 -18 -84 -46Z"/>'
        + '<path class="ml-peek-eye" d="M84 -46L26 -24C28 -4 44 6 62 4C80 2 90 -18 84 -46Z"/>'
        + '</g>'
        + '</g>'
        + '<ellipse class="ml-ripple ml-ripple--in" cx="0" cy="0" rx="195" ry="26"/>'
        + '<ellipse class="ml-ripple ml-ripple--out" cx="0" cy="0" rx="195" ry="26"/>'
        + '</g></g>';
}

function shadowLurkBack() {
    return `<g transform="translate(0 ${PORTAL_Y})"><g class="ml-shadow">`
        + '<ellipse class="ml-shadow-core ml-portal-pool" cx="0" cy="0" rx="230" ry="34"/>'
        + '<ellipse class="ml-shadow-glow" cx="0" cy="0" rx="205" ry="26"/>'
        + '<ellipse class="ml-ripple ml-ripple--out" cx="0" cy="0" rx="205" ry="28"/>'
        + '</g></g>';
}

function shadowLurkFront() {
    return `<g transform="translate(0 ${PORTAL_Y})"><g class="ml-shadow">`
        + '<path class="ml-portal-lip" d="M-212 4Q0 42 212 4"/>'
        + '</g></g>';
}

function ghostPhaseShadow() {
    return `<g transform="translate(0 ${PORTAL_Y})"><g class="ml-shadow">`
        + '<ellipse class="ml-shadow-core" cx="0" cy="0" rx="210" ry="28"/>'
        + '<ellipse class="ml-shadow-glow" cx="0" cy="0" rx="185" ry="22"/>'
        + '<ellipse class="ml-ripple ml-ripple--out" cx="0" cy="0" rx="195" ry="26"/>'
        + '</g></g>';
}

function ghostTrailLayer() {
    const head = headPath();
    return `<g transform="translate(0 ${FOOT})"><g class="ml-trail"><g transform="translate(0 ${-FOOT})">`
        + `<g transform="rotate(${LOADER_TILT} ${HEAD_PIVOT[0]} ${HEAD_PIVOT[1]})">`
        + `<path class="ml-trail-shape" d="${head}"/>`
        + '</g></g></g></g>';
}

export function assembleLoadingScene(variant, { bodyMarkup, extraDefs = '', uid = 'ml-', tone, isBot = false }) {
    const portalClip = variant.id === 'shadowLurk'
        ? `<clipPath id="${uid}portal"><rect x="-640" y="-760" width="1280" height="${PORTAL_Y + 764}"/></clipPath>`
        : '';
    const defs = (extraDefs || portalClip) ? `<defs>${extraDefs}${portalClip}</defs>` : '';
    const rootClass = `m-root${isBot ? ' bot-root' : ''} ml-root ml-root--${variant.id}`;
    const bodyWrapped = `<g transform="translate(0 ${FOOT})"><g class="ml-body"><g transform="translate(0 ${-FOOT})">${bodyMarkup}</g></g></g>`;

    if (variant.id === 'shadowLurk') {
        return defs
            + `<g class="${rootClass}"${toneAttrOf(tone)}>`
            + shadowLurkBack()
            + `<g clip-path="url(#${uid}portal)">${bodyWrapped}</g>`
            + shadowLurkFront()
            + '</g>';
    }

    if (variant.id === 'ghostPhase') {
        return defs
            + `<g class="${rootClass}"${toneAttrOf(tone)}>`
            + ghostPhaseShadow()
            + ghostTrailLayer()
            + bodyWrapped
            + '</g>';
    }

    return defs
        + `<g class="${rootClass}"${toneAttrOf(tone)}>`
        + shadowPeekLayer()
        + bodyWrapped
        + '</g>';
}

/** Line-mascot SVG inner markup for a fluid shadow/ghost loading variant. */
export function loadingLineMarkup(variantName = 'shadowPeek', { uid = 'ml-', tone, px = 88 } = {}) {
    const variant = variantOf(variantName);
    const K = strokeFor(px);
    const head = headPath();
    const sparks = `<g transform="translate(182 -310)"><g class="ml-sparks"><g transform="translate(-182 310)">${SPARKS.default(1)}</g></g></g>`;
    const bodyMarkup = `<g transform="rotate(${LOADER_TILT} ${HEAD_PIVOT[0]} ${HEAD_PIVOT[1]})">`
        + `<path d="${head}" fill="var(--m-bg)"/>`
        + `<path d="${head}" fill="none" stroke="var(--m-line)" stroke-width="${f(STROKE * K)}" stroke-linejoin="miter" stroke-miterlimit="10"/>`
        + `<path d="${BARBS}" fill="var(--m-line)"/>`
        + faceStack(variant, K)
        + sparks
        + '</g>';

    return assembleLoadingScene(variant, { bodyMarkup, uid, tone, isBot: false });
}
