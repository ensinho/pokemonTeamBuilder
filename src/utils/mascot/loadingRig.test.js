import { describe, it, expect } from 'vitest';
import { LOADING_VARIANTS, LOADER_VIEW, loadingLineMarkup, loadingBotMarkup } from './loadingRig.js';

const NO_NAN = /NaN|undefined|Infinity/;

describe('loadingRig', () => {
    it('exports the three clean shadow/ghost proposals with positive durations', () => {
        expect(Object.keys(LOADING_VARIANTS)).toEqual(['shadowPeek', 'shadowLurk', 'ghostPhase']);
        expect(LOADER_VIEW.split(/\s+/)).toHaveLength(4);
        for (const v of Object.values(LOADING_VARIANTS)) {
            expect(v.durationMs).toBeGreaterThan(1500);
        }
    });

    it('draws clean line markup for all three proposals without NaN or external props', () => {
        for (const id of Object.keys(LOADING_VARIANTS)) {
            const svg = loadingLineMarkup(id, { uid: `l-${id}-`, px: 88 });
            expect(svg, id).not.toMatch(NO_NAN);
            expect(svg).toContain(`ml-root--${id}`);
            expect(svg).toContain('ml-shadow');
            expect(svg).toContain('ml-body');
            expect(svg).toContain('ml-sparks');
            expect(svg).toContain('ml-face--calm');
            expect(svg).toContain('ml-face--effort');
            expect(svg).toContain('ml-face--joy');
        }
        expect(loadingLineMarkup('shadowPeek')).toContain('ml-shadow-dome');
        expect(loadingLineMarkup('shadowPeek')).toContain('ml-peek-eyes');
        expect(loadingLineMarkup('shadowLurk', { uid: 'lk-' })).toContain('id="lk-portal"');
        expect(loadingLineMarkup('shadowLurk')).toContain('ml-portal-lip');
        expect(loadingLineMarkup('ghostPhase')).toContain('ml-trail');
    });

    it('draws clean 3D bot markup for all three proposals with self-contained defs', () => {
        for (const id of Object.keys(LOADING_VARIANTS)) {
            const svg = loadingBotMarkup(id, { uid: `test-${id}-`, px: 88 });
            expect(svg, id).not.toMatch(NO_NAN);
            expect(svg).toContain('bot-root');
            expect(svg).toContain('bot-face');
            expect(svg).toContain('ml-body');
            expect(svg).toContain('ml-sparks');
            expect(svg).toMatch(/class="bs5"/);
            expect(svg).toMatch(/class="bs10"/);
            const used = [...svg.matchAll(/href="#(test-[a-zA-Z]+-p\d[zx]\d+)"/g)].map((m) => m[1]);
            expect(used.length).toBeGreaterThan(5);
            for (const refId of used) {
                expect(svg).toContain(`id="${refId}"`);
            }
        }
    });

    it('applies type and shiny tones through inline --m-line tokens without raw colours', () => {
        const fire = loadingBotMarkup('shadowPeek', { tone: 'fire' });
        const shiny = loadingLineMarkup('shadowLurk', { tone: 'shiny' });
        expect(fire).toContain('--m-line:');
        expect(shiny).toContain('--mascot-shiny');
    });
});
