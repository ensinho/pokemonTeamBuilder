import { describe, it, expect } from 'vitest';

import { DOUBLES_FORMAT } from '../../challenge/constants.js';
import { dailyTeamFor } from '../../challenge/dailyTeam.js';
import { createMatch, snapshot } from '../../challenge/engine.js';
import { championTeamTextFor } from '../../challenge/rotation.js';
import { createEstimator } from '../estimate.js';
import { estimationClone } from '../fog.js';
import MODEL from '../models/winprob-doubles-v1.js';
import { winProbDoublesFull } from '../observe.js';
import { DOUBLES_FEATURE_VERSION, DOUBLES_WIN_FEATURES, championHpShare, doublesWinFeatures } from './features.js';

const DAY = '2026-12-16';

const doublesMatch = (teams) => createMatch({
    seed: [3, 1, 4, 1],
    teams,
    names: { p1: 'Trainer', p2: 'Champion' },
    format: DOUBLES_FORMAT,
});

const realMatch = () => doublesMatch({ p1: dailyTeamFor(DAY, 'steven', 'doubles').showdownText, p2: championTeamTextFor(DAY, 'steven') });

/** A clone to edit freely: the estimator's battle is never the match's. */
const featuresOf = (battle) => {
    const est = createEstimator(estimationClone(snapshot(battle)));
    return { est, x: doublesWinFeatures({ battle: est.battle, est }) };
};

/** Faint `count` of a side's Pokémon on a clone, as the sim leaves them. */
const faint = (battle, sideIndex, count) => {
    const clone = estimationClone(snapshot(battle));
    clone.sides[sideIndex].pokemon.slice(0, count).forEach((mon) => {
        mon.hp = 0;
        mon.fainted = true;
    });
    return clone;
};

describe('the doubles win features', () => {
    it('describe the opening of a real double battle', () => {
        const { x } = featuresOf(realMatch().battle);
        expect(x).toHaveLength(DOUBLES_WIN_FEATURES.length);
        expect(x.every(Number.isFinite)).toBe(true);
        const named = Object.fromEntries(DOUBLES_WIN_FEATURES.map((name, i) => [name, x[i]]));
        // Six against six at full HP, two on the field each: only the matchup and speed differ.
        expect(named).toMatchObject({ aliveDiff: 0, hpSumDiff: 0, fieldHpDiff: 0, fieldDiff: 0, boostDiff: 0, statusDiff: 0 });
        expect(Math.abs(named.speedDiff)).toBeLessThanOrEqual(1);
    });

    it('read both positions: a mirror match is even on every one', () => {
        const team = dailyTeamFor(DAY, 'cynthia', 'doubles').showdownText;
        const x = featuresOf(doublesMatch({ p1: team, p2: team }).battle).x;
        expect(x.map((v) => Math.round(v * 1000) / 1000)).toEqual(x.map(() => 0));
    });

    it('lean toward the side with more Pokémon left', () => {
        const battle = faint(realMatch().battle, 0, 3);
        const est = createEstimator(estimationClone(snapshot(battle)));
        const [aliveDiff, hpSumDiff, fieldHpDiff] = doublesWinFeatures({ battle: est.battle, est });
        expect(aliveDiff).toBe(3);
        expect(hpSumDiff).toBeCloseTo(3, 5);
        // The two on the player's field fainted: hers stand alone.
        expect(fieldHpDiff).toBeCloseTo(2, 5);
    });

    it('keep the HP share it replaces next to it', () => {
        expect(championHpShare(realMatch().battle)).toBe(0.5);
        expect(championHpShare(faint(realMatch().battle, 1, 6))).toBe(0);
    });
});

describe('the doubles win model', () => {
    it('reads the features it was trained on', () => {
        expect(MODEL.version).toBe('winprob-doubles-v1');
        expect(MODEL.featureVersion).toBe(DOUBLES_FEATURE_VERSION);
        expect(MODEL.features).toEqual(DOUBLES_WIN_FEATURES);
        expect(MODEL.weights).toHaveLength(DOUBLES_WIN_FEATURES.length);
    });

    it('beat the HP share curve it replaced, and is calibrated (the F5 bar)', () => {
        const { metrics } = MODEL;
        expect(metrics.logLoss).toBeLessThan(metrics.hpShareLogLoss);
        expect(metrics.logLoss).toBeLessThan(metrics.hpShareCalibratedLogLoss);
        expect(metrics.brier).toBeLessThan(metrics.hpShareBrier);
        expect(metrics.ece).toBeLessThanOrEqual(0.05);
    });

    it("gives the player's chance, falling as their team falls", () => {
        const { battle } = realMatch();
        const opening = winProbDoublesFull(snapshot(battle));
        expect(opening).toBeGreaterThan(0.05);
        expect(opening).toBeLessThan(0.95);
        const behind = winProbDoublesFull(snapshot(faint(battle, 0, 4)));
        expect(behind).toBeLessThan(opening);
        expect(behind).toBeLessThan(0.2);
        const ahead = winProbDoublesFull(snapshot(faint(battle, 1, 4)));
        expect(ahead).toBeGreaterThan(0.8);
    });

    it('draws nothing without a model (the endpoint then uses the HP share)', () => {
        expect(winProbDoublesFull(snapshot(realMatch().battle), null)).toBeNull();
    });
});
