/**
 * 3D-bot SVG inner markup for the fluid shadow/ghost loading animations
 * (2026-11-25). Loaded through `mascot/botEngine.js` so the 3D volume stays
 * off the boot path.
 */
import { HEAD_PIVOT, clamp, f } from '../rig.js';
import { variantOf, strokeFor, faceStack, assembleLoadingScene } from '../loadingLine.js';
import { botVolume } from './frame.js';
import { RIG_TO_BOX, RIG_SCALE } from './definition.js';
import { viewBasis, activeStack, planeMatrix, sidePlaneMatrix, projectPoint } from '../../../vendor/open-bot-avatar/render.js';

const TILT = Number(/rotate\(([-\d.]+)/.exec(RIG_TO_BOX)[1]);
const BOX_TO_RIG = (() => {
    const [, tx, ty] = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(RIG_TO_BOX).map(Number);
    return `rotate(${-TILT} ${HEAD_PIVOT[0]} ${HEAD_PIVOT[1]}) scale(${1 / RIG_SCALE}) translate(${-tx} ${-ty})`;
})();

const SPARK_PARTS = new Set([3, 4]);
const SHADES = 10;
const LINE = 27.75 * RIG_SCALE * 0.75;
const LINE_FADE = 1.6;
const BOT_REST_YAW = -0.09;
const BOT_REST_PITCH = 0.04;

const r4 = (n) => Math.round(n * 10000) / 10000;
const mat = (m) => `matrix(${m.map((v, i) => (i < 4 ? r4(v) : f(v * 10) / 10)).join(' ')})`;

function drawnBotSlices(P, v, pxPerUnit) {
    const stack = activeStack(v);
    const sweep = Math.hypot(v.sY, v.cY * v.sP);
    const inset = Math.min(Math.abs(v.cY), Math.abs(v.cP));
    const gap = pxPerUnit > 0 ? 0.75 / pxPerUnit : 0;
    const out = [];
    let last = -Infinity;
    let part = -1;
    let count = 0;
    const list = P.slices.filter((x) => x.axis === stack);
    list.forEach((x) => {
        if (x.part !== part) {
            part = x.part;
            last = -Infinity;
            count = list.filter((y) => y.part === part).length;
        }
        const core = x.s.axis === 'z' && x.s.at === 0 && x.s.inset === 0;
        const kept = core || x.index === 0 || x.index === count - 1 || x.s.at - last >= gap;
        if (kept) last = x.s.at;
        const hidden = x.s.axis === 'z' && x.s.at < 0 && x.s.inset > 0 && !(Math.abs(x.s.at) * sweep > x.s.inset * inset);
        if (kept && !hidden) out.push(x);
    });
    return { stack, list: out };
}

function shadeOf(P, x, depthRank, lineK) {
    const part = P.vol.parts[x.part];
    if (x.axis === 'z') {
        const half = SHADES / 2;
        if (x.s.at < 0 || x.part !== 0) return Math.round((1 + clamp(x.s.at / (part.depth / 2 || 1), -1, 0)) * half);
        return half + Math.round(clamp((x.s.inset - LINE * lineK) / LINE_FADE, 0, 1) * half);
    }
    return Math.round(depthRank * (SHADES / 2));
}

/** 3D-bot SVG inner markup for a fluid shadow/ghost loading variant. */
export function loadingBotMarkup(variantName = 'shadowPeek', { uid = 'ml-', tone, px = 88 } = {}) {
    const variant = variantOf(variantName);
    const K = strokeFor(px);
    const P = botVolume();
    const v = viewBasis(BOT_REST_YAW, BOT_REST_PITCH);
    const pxPerUnit = (px / 1040) / RIG_SCALE;
    const { stack, list } = drawnBotSlices(P, v, pxPerUnit);

    const items = list.map((x) => {
        const part = P.vol.parts[x.part];
        const m = x.axis === 'z' ? planeMatrix(v, x.s.at, P.pivot) : sidePlaneMatrix(v, x.s.at, P.pivot);
        const [rx, ry] = x.part === P.vol.eyePart ? [P.def.eyes.x, P.def.eyes.y] : part.center;
        const depth = x.axis === 'z' ? projectPoint(v, [rx, ry, x.s.at], P.pivot)[2] : projectPoint(v, [x.s.at, ry, 0], P.pivot)[2];
        return { x, m, depth };
    }).sort((a, b) => a.depth - b.depth);

    const ranks = new Map();
    if (stack === 'x') {
        for (const part of new Set(items.map((it) => it.x.part))) {
            const mine = items.filter((it) => it.x.part === part);
            mine.forEach((it, i) => ranks.set(it, mine.length > 1 ? i / (mine.length - 1) : 1));
        }
    }

    let bodySlices = '';
    let sparkSlices = '';
    let outline = '';
    const usedIds = new Set();
    for (const it of items) {
        usedIds.add(it.x.id);
        const use = `<use href="#${uid}${it.x.id}" transform="${mat(it.m)}"`;
        const shaded = `${use} class="bs${shadeOf(P, it.x, ranks.get(it) ?? 1, Math.min(K, 2.2))}"/>`;
        if (SPARK_PARTS.has(it.x.part)) sparkSlices += shaded;
        else bodySlices += shaded;
        if (it.x.part === 0) outline += `${use}/>`;
    }

    const extraDefs = [...usedIds].map((id) => {
        const s = P.slices.find((x) => x.id === id).s;
        return `<path id="${uid}${id}" d="${s.d}"${s.evenOdd ? ' fill-rule="evenodd"' : ''}/>`;
    }).join('');

    const plane = mat(planeMatrix(v, P.faceZ, P.pivot));
    const face = `<clipPath id="${uid}clip">${outline}</clipPath>`
        + `<g clip-path="url(#${uid}clip)" class="bot-face"><g transform="${plane}"><g transform="${RIG_TO_BOX}">`
        + faceStack(variant, K)
        + '</g></g></g>';

    const sparksGroup = '<g transform="translate(182 -310)"><g class="ml-sparks"><g transform="translate(-182 310)">'
        + `<g transform="${BOX_TO_RIG}">${sparkSlices}</g>`
        + '</g></g></g>';

    const bodyMarkup = `<g transform="${BOX_TO_RIG}">${bodySlices}${face}</g>${sparksGroup}`;
    return assembleLoadingScene(variant, { bodyMarkup, extraDefs, uid, tone, isBot: true });
}
