import { GHOST_PATH, GHOST_BOX } from '../../utils/brandIntro';
import { ICON_INNER, ICON_VIEW } from '../../utils/mascot/icon';
import { getPokemonArtworkSpriteUrl } from '../../utils/pokemonSprites';
import { toOriginUrl } from '../../utils/assetHost';
import { wrappedImageLayout } from '../../utils/wrapped';

/**
 * The year's poster as a picture (PokemonBuilder Wrapped, 2026-12-03): the
 * brand's night, the archetype's type colour as the light in it, the
 * mascot's own silhouette as the big shape, the trainer's #1 Pokémon (its
 * official artwork) standing on a platform, the archetype's name, the top
 * five and four figures. 9:16 for a story, 4:5 for the feed. Geometry from
 * utils/wrapped.js `wrappedImageLayout`; every word arrives worded from the
 * component.
 *
 * Drawn when the poster opens, so the tap that shares it can call
 * `navigator.share` at once (a phone refuses a share after awaited work —
 * drawReceiptShare.js).
 */
// Canvas paint: the brand layer's values (index.css → BRAND LAYER), which a
// picture cannot read from CSS. A picture is the same in every theme.
const NIGHT = '#160E28';
const WHITE = '#FFFFFF';
const MUTED = 'rgba(255,255,255,0.66)';
const FAINT = 'rgba(255,255,255,0.12)';
const GOLD = '#FFD23F';
const VOLT = '#7C3AFF';
const MONO = "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace";
const BODY = "'Space Grotesk', system-ui, sans-serif";
const HEADING = "'Unbounded', 'Space Grotesk', system-ui, sans-serif";

const loadImage = (src, cors = false) => new Promise((resolve) => {
    if (!src) { resolve(null); return; }
    const img = new Image();
    if (cors) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
});

/** Official artwork from wherever it is served, falling back to its origin (the mirror may lack CORS). */
const loadArtwork = async (id) => {
    if (!id) return null;
    const url = getPokemonArtworkSpriteUrl(id);
    return (await loadImage(url, true)) || (toOriginUrl(url) !== url ? loadImage(toOriginUrl(url), true) : null);
};

const mascotUrl = () => {
    const paint = { line: WHITE, fill: NIGHT, eye: WHITE, fang: WHITE, 'fang-edge': NIGHT, mouth: WHITE, blush: 'rgba(255,61,154,0.7)' };
    const inner = ICON_INNER.replace(/var\(--m-([a-z-]+)\)/g, (_, name) => paint[name] || WHITE);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${ICON_VIEW}" width="240" height="240">${inner}</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const spaced = (ctx, px) => { if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`; };

const fit = (ctx, text, max) => {
    if (ctx.measureText(text).width <= max) return text;
    let s = text;
    while (s.length > 1 && ctx.measureText(`${s}…`).width > max) s = s.slice(0, -1);
    return `${s}…`;
};

/** The largest size (≤ `size`) at which `text` fits `max`. */
const fitSize = (ctx, text, family, weight, size, max, min = 28) => {
    let s = size;
    ctx.font = `${weight} ${s}px ${family}`;
    while (s > min && ctx.measureText(text).width > max) {
        s -= 2;
        ctx.font = `${weight} ${s}px ${family}`;
    }
    return s;
};

const withAlpha = (hex, alpha) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return `rgba(124,58,255,${alpha})`;
    const n = parseInt(m[1], 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
};

/**
 * @param {object} spec
 *   format     'story' | 'post'
 *   tone       the archetype's type colour (canon hex)
 *   artId      the Pokémon standing on the poster (the #1, else the archetype's)
 *   kicker     "PokemonBuilder Wrapped"
 *   year       2026
 *   trainer    "Treinador Enzo"
 *   title      the archetype's name
 *   topLabel   "Top Pokémon"
 *   top        names, ≤ 5
 *   figuresLabel
 *   figures    [{label, value}] × 4
 *   site       "pokemonbuilder.app/wrapped"
 *   wordmarkUrl
 */
export async function drawWrappedShare(canvas, spec) {
    const l = wrappedImageLayout(spec.format);
    canvas.width = l.width;
    canvas.height = l.height;
    const ctx = canvas.getContext('2d');
    try { await document.fonts?.ready; } catch { /* draw with what loaded */ }
    const [art, wordmark, face] = await Promise.all([
        loadArtwork(spec.artId),
        loadImage(spec.wordmarkUrl),
        loadImage(mascotUrl()),
    ]);
    const tone = spec.tone || VOLT;

    // ── the night, lit by the archetype's type ──
    ctx.fillStyle = NIGHT;
    ctx.fillRect(0, 0, l.width, l.height);
    const cx = l.width / 2;
    const cy = l.art.top + l.art.size * 0.55;
    const pool = ctx.createRadialGradient(cx, cy, 20, cx, cy, l.width * 0.9);
    pool.addColorStop(0, withAlpha(tone, 0.62));
    pool.addColorStop(0.55, withAlpha(tone, 0.16));
    pool.addColorStop(1, withAlpha(tone, 0));
    ctx.fillStyle = pool;
    ctx.fillRect(0, 0, l.width, l.height);

    // the mascot's silhouette as the poster's big shape, cut by the frame
    ctx.save();
    const ghostScale = (l.width * 1.25) / GHOST_BOX.w;
    ctx.translate(cx + l.width * 0.12, cy - l.art.size * 0.05);
    ctx.rotate(-0.12);
    ctx.scale(ghostScale, ghostScale);
    ctx.fillStyle = withAlpha(tone, 0.2);
    ctx.fill(new Path2D(GHOST_PATH));
    ctx.lineWidth = 6 / ghostScale;
    ctx.strokeStyle = withAlpha(WHITE, 0.08);
    ctx.stroke(new Path2D(GHOST_PATH));
    ctx.restore();

    // a dot grid, the app's ground
    ctx.fillStyle = FAINT;
    for (let y = 40; y < l.height; y += 48) {
        for (let x = 40; x < l.width; x += 48) {
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // ── head: the wordmark and the year's tag ──
    const headMid = l.head.top + l.head.height / 2;
    if (wordmark) {
        const h = l.head.height * 0.62;
        const w = (wordmark.naturalWidth / wordmark.naturalHeight) * h || h * 4;
        ctx.drawImage(wordmark, l.pad, headMid - h / 2, Math.min(w, l.width * 0.55), h);
    }
    ctx.font = `700 34px ${MONO}`;
    spaced(ctx, 4);
    const tag = `${spec.kicker} ${spec.year}`.toUpperCase();
    const tagW = Math.min(ctx.measureText(tag).width + 56, l.width * 0.4);
    const tagX = l.width - l.pad - tagW;
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.roundRect(tagX, headMid - 34, tagW, 68, 34);
    ctx.fill();
    ctx.fillStyle = NIGHT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${fitSize(ctx, tag, MONO, 700, 30, tagW - 40, 18)}px ${MONO}`;
    ctx.fillText(tag, tagX + tagW / 2, headMid + 2);
    spaced(ctx, 0);

    // ── the Pokémon on its platform ──
    const platformY = l.art.top + l.art.size * 0.9;
    ctx.fillStyle = withAlpha(tone, 0.55);
    ctx.beginPath();
    ctx.ellipse(cx, platformY, l.art.size * 0.42, l.art.size * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = withAlpha(WHITE, 0.25);
    ctx.lineWidth = 3;
    ctx.stroke();
    if (art) {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 40;
        ctx.shadowOffsetY = 18;
        ctx.drawImage(art, l.art.x, l.art.top, l.art.size, l.art.size);
        ctx.restore();
    }

    // ── the trainer and the archetype ──
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${spec.format === 'post' ? 30 : 36}px ${MONO}`;
    spaced(ctx, 3);
    ctx.fillText(fit(ctx, spec.trainer.toUpperCase(), l.width - l.pad * 2), cx, l.title.top + 40);
    spaced(ctx, -1);
    ctx.fillStyle = WHITE;
    const titleSize = fitSize(ctx, spec.title, HEADING, 700, spec.format === 'post' ? 76 : 92, l.width - l.pad * 2, 40);
    ctx.font = `700 ${titleSize}px ${HEADING}`;
    ctx.fillText(spec.title, cx, l.title.top + 40 + titleSize + 10);
    spaced(ctx, 0);

    // ── two columns: top Pokémon · the year in figures ──
    const colW = (l.width - l.pad * 2 - 24) / 2;
    const lists = [
        { x: l.columns.left, label: spec.topLabel, rows: spec.top.map((name, i) => ({ key: String(i + 1), value: name })) },
        { x: l.columns.mid, label: spec.figuresLabel, rows: spec.figures.map((f) => ({ key: f.label, value: String(f.value), figure: true })) },
    ];
    ctx.strokeStyle = withAlpha(WHITE, 0.16);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(l.columns.left, l.columns.top);
    ctx.lineTo(l.columns.right, l.columns.top);
    ctx.stroke();
    const rowH = l.columns.rowH;
    for (const list of lists) {
        ctx.textAlign = 'left';
        ctx.fillStyle = MUTED;
        ctx.font = `700 ${spec.format === 'post' ? 24 : 28}px ${MONO}`;
        spaced(ctx, 3);
        ctx.fillText(list.label.toUpperCase(), list.x, l.columns.top + rowH * 0.62);
        spaced(ctx, 0);
        list.rows.forEach((row, i) => {
            const y = l.columns.top + rowH * (i + 1) + rowH * 0.62;
            if (row.figure) {
                ctx.fillStyle = MUTED;
                ctx.font = `500 ${spec.format === 'post' ? 26 : 30}px ${BODY}`;
                ctx.fillText(fit(ctx, row.key, colW * 0.58), list.x, y);
                ctx.fillStyle = i === 0 ? GOLD : WHITE;
                ctx.font = `700 ${spec.format === 'post' ? 44 : 52}px ${MONO}`;
                ctx.textAlign = 'right';
                ctx.fillText(row.value, list.x + colW, y + 4);
                ctx.textAlign = 'left';
            } else {
                ctx.fillStyle = i === 0 ? GOLD : MUTED;
                ctx.font = `700 ${spec.format === 'post' ? 32 : 36}px ${MONO}`;
                ctx.fillText(row.key, list.x, y);
                ctx.fillStyle = WHITE;
                ctx.font = `${i === 0 ? 700 : 500} ${spec.format === 'post' ? 36 : 42}px ${BODY}`;
                ctx.fillText(fit(ctx, row.value, colW - 60), list.x + 56, y);
            }
        });
    }

    // ── footer: his face and where to make yours ──
    const footMid = l.footer.top + l.footer.height / 2;
    if (face) ctx.drawImage(face, l.pad, footMid - 36, 72, 72);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = WHITE;
    ctx.font = `700 34px ${MONO}`;
    ctx.fillText(spec.site, l.pad + 92, footMid);
    ctx.textBaseline = 'alphabetic';
    return canvas;
}

/** The poster as a PNG blob (null if the canvas refuses — a tainted image). */
export async function renderWrappedShareBlob(spec) {
    const canvas = document.createElement('canvas');
    await drawWrappedShare(canvas, spec);
    return new Promise((resolve) => {
        try {
            canvas.toBlob((blob) => resolve(blob), 'image/png');
        } catch {
            resolve(null);
        }
    });
}
