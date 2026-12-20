import { memo, useRef } from 'react';

import { useSpriteFeet } from '../../../../../hooks/useSpriteFeet';
import { useTranslation } from '../../../../../hooks/useTranslation';
import { BOOST_STATS, boostMultiplier, sideConditions } from '../../../../../utils/battleState';
import { isHardHit } from '../../../../../utils/battleTimeline';
import { trainerSpriteUrl } from '../../../../../utils/challengeView';
import { BallRow, Combatant, ConditionChip, FieldRow, HpBox, MoveFx, SceneFlare, StatFx } from '../DsBattleScene';
import { DsTextBox } from '../DsTextBox';
import '../../../../../styles/ds-doubles.css';

const CHAMPION_SPRITE = trainerSpriteUrl('cynthia-gen4');

/*
 * A double battle's stage, in DS pixels (256 × 192), as Black & White lays it
 * out: two on each platform. From where you stand the foe's `a` is the far one
 * on the right and its `b` the near one on the left; yours are `a` on the left,
 * `b` beside it. Every moment's effect starts and lands on these spots.
 * Mirrored in ds-doubles.css (the platforms, the sprites, the four boxes).
 */
const SPOTS = {
    p2a: { x: 218, body: 61 },
    p2b: { x: 168, body: 67 },
    p1a: { x: 44, body: 120 },
    p1b: { x: 120, body: 117 },
};

const SHAKERS = new Set(['ground', 'rock', 'fighting']);

/**
 * What one Pokémon carries, inside its own box: its stat stages, then what
 * clings to it (Substitute, Leech Seed). The side's screens and hazards stand
 * apart (`SideChips`), because they outlive it.
 */
function MonChips({ mon, sideId, slot, current }) {
    const { t } = useTranslation();
    if (!mon || mon.fainted) return null;
    const stats = BOOST_STATS.filter((stat) => mon.boosts?.[stat]);
    const clinging = sideConditions({ conditions: {} }, mon);
    if (!stats.length && !clinging.length) return null;
    return (
        <ul className="ds-boosts is-inline">
            {stats.map((stat) => {
                const stage = mon.boosts[stat];
                const signed = stage > 0 ? `+${stage}` : `${stage}`;
                const fresh = current?.type === 'stat' && current.side === sideId && (current.slot || 'a') === slot && current.stat === stat;
                return (
                    <li
                        key={stat}
                        className={`ds-boost ${stage > 0 ? 'is-up' : 'is-down'} ${fresh ? 'is-fresh' : ''}`}
                        title={`${t(`challenge.text.stats.${stat}`)} ${signed} · ×${Number(boostMultiplier(stat, stage).toFixed(2))}`}
                    >
                        <span className="ds-boost__arrow" aria-hidden="true" />
                        <span className="ds-boost__n">{Math.abs(stage)}</span>
                        <span className="ds-boost__stat">{t(`challenge.battle.boost.${stat}`)}</span>
                    </li>
                );
            })}
            {clinging.map((chip) => <ConditionChip key={chip.id} {...chip} />)}
        </ul>
    );
}

/** A side's screens and hazards, beside its two boxes. */
function SideChips({ side, mine }) {
    const chips = sideConditions(side, null);
    if (!chips.length) return null;
    return (
        <ul className={`ds-boosts is-side ${mine ? 'is-mine' : 'is-foe'}`}>
            {chips.map((chip) => <ConditionChip key={chip.id} {...chip} />)}
        </ul>
    );
}

/**
 * The battle as `DsBattleScene` draws it, with two Pokémon a side (2026-12-19,
 * F3). Its own chunk with its own CSS: a single battle never loads it.
 *
 * `aiming` (a move waiting for its target, `useDoublesTurn`): the targets it
 * can take glow on the field and are tapped right there — the picker under
 * the field offers the same, for the thumb and the keyboard.
 */
export const DsBattleSceneDoubles = memo(function DsBattleSceneDoubles({
    field, current, text, speaker, foeBalls, myBalls, switchKeys, moveMeta, championName, onAdvance, showArrow, reducedMotion,
    messageMode = 'band', foeSprite = null, foeName = championName, mascot = null,
    holdBind = null, rush = false, instant = false, waiting = false, aiming = null, onAim = null,
}) {
    const feetTable = useSpriteFeet();
    const foe = field?.theirs?.slots || {};
    const mine = field?.mine?.slots || {};
    const anyFoe = Boolean(foe.a || foe.b);
    const anyMine = Boolean(mine.a || mine.b);
    const flash = isHardHit(current);
    const lastMove = useRef(null);
    if (current?.type === 'move') lastMove.current = current;
    const fxEvent = current?.type === 'hp' && current.strike && lastMove.current?.move === current.strike.move ? lastMove.current : current;
    const weather = field?.weather || null;
    const moveMetaNow = current?.type === 'move' && !current.still && !current.miss ? moveMeta(current.move) : null;
    const shake = moveMetaNow?.category === 'Physical' && SHAKERS.has(moveMetaNow.type) && !reducedMotion;

    // `theirs a` → 1, `mine b` → -2: the target numbers the picker answers with.
    const targetable = new Map((aiming?.options || []).filter((option) => option.live).map((option) => [`${option.side}${option.slot}`, option.loc]));
    const combatant = (side, slot) => {
        const loc = targetable.get(`${side === 'foe' ? 'theirs' : 'mine'}${slot}`);
        const sideId = side === 'foe' ? 'p2' : 'p1';
        return (
            <Combatant
                key={`${side}-${slot}-${switchKeys[`${sideId}${slot}`] ?? 0}`}
                mon={(side === 'foe' ? foe : mine)[slot] || null}
                side={side}
                slot={slot}
                current={current}
                feetTable={feetTable}
                reducedMotion={reducedMotion}
                targetable={loc != null}
                onTarget={loc != null && onAim ? () => onAim(loc) : null}
            />
        );
    };

    return (
        <div
            className={`ds-battle is-doubles ${weather ? `is-weather-${String(weather).toLowerCase()}` : ''} ${shake ? 'is-shake' : ''} ${rush ? 'is-rush' : ''} ${aiming ? 'is-aiming' : ''}`}
            {...holdBind}
        >
            <div className="ds-battle__sky" aria-hidden="true" />
            <div className="ds-battle__ground" aria-hidden="true" />
            <div className="ds-platform is-foe" aria-hidden="true" />
            <div className="ds-platform is-mine" aria-hidden="true" />

            <img
                className={`ds-trainer ${anyFoe ? 'is-gone' : ''}`}
                src={foeSprite || CHAMPION_SPRITE}
                alt={championName}
                width={80}
                height={80}
                decoding="async"
                draggable="false"
            />

            {/* Far to near, so the nearer one stands in front. */}
            {combatant('foe', 'a')}
            {combatant('foe', 'b')}
            {combatant('mine', 'a')}
            {combatant('mine', 'b')}

            <MoveFx key={`fx-${fxEvent?.lineIndex ?? 'none'}`} event={fxEvent} meta={fxEvent?.type === 'move' ? moveMeta(fxEvent.move) : null} spots={SPOTS} />
            {!reducedMotion && <SceneFlare key={`flare-${current?.lineIndex ?? 'none'}`} current={current} moveMeta={moveMeta} foeName={foeName} spots={SPOTS} />}
            {!reducedMotion && <StatFx key={`stat-${current?.lineIndex ?? 'none'}`} event={current} spots={SPOTS} />}

            <div className="ds-boxes is-foe">
                {['a', 'b'].map((slot) => (
                    <HpBox key={slot} mon={foe[slot] || null} mine={false} slot={slot}>
                        <MonChips mon={foe[slot]} sideId="p2" slot={slot} current={current} />
                    </HpBox>
                ))}
                <SideChips side={field?.theirs} mine={false} />
            </div>
            <div className="ds-boxes is-mine">
                <SideChips side={field?.mine} mine />
                {['a', 'b'].map((slot) => (
                    <HpBox key={slot} mon={mine[slot] || null} mine slot={slot}>
                        <MonChips mon={mine[slot]} sideId="p1" slot={slot} current={current} />
                    </HpBox>
                ))}
            </div>
            <FieldRow field={field} />
            {!anyFoe && <BallRow slots={foeBalls} mine={false} />}
            {!anyMine && <BallRow slots={myBalls} mine />}

            {flash && !reducedMotion && <div key={`flash-${current.lineIndex}`} className="ds-flash" aria-hidden="true" />}
            {rush && <span className="ds-rush" aria-hidden="true">▶▶</span>}

            {messageMode === 'band' && (
                <>
                    <DsTextBox text={text} speaker={speaker} showArrow={showArrow} onAdvance={onAdvance} reducedMotion={reducedMotion} msPerChar={14} variant="band" instant={instant} waiting={waiting} />
                    {mascot}
                </>
            )}
        </div>
    );
});

export default DsBattleSceneDoubles;
