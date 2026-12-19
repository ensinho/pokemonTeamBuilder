import { ChevronLeft } from 'lucide-react';
import { typeColors } from '../../../../../constants/types';
import { useTranslation } from '../../../../../hooks/useTranslation';
import { getBattleIcon, handleBattleSpriteError } from '../../../../../utils/battleSprites';
import { hpTone } from '../../../../../utils/battleState';
import { moveMatchup, multiplierLabel } from '../../../../../utils/moveMatchup';
import '../../../../../styles/ds-doubles.css';

/*
 * The field as the picker draws it, top to bottom and left to right as you see
 * it: their near one (b) and far one (a), then yours, a then b. Target numbers
 * are the sim's (`doublesTurn.locSpot`).
 */
const GRID = [2, 1, -1, -2];

/**
 * Where a move goes, in a double battle (2026-12-19, F3): the four positions
 * as party cards in the field's own layout, the ones the move can take lit,
 * each foe with what the move would do to it, your partner with a warning —
 * never a block: hitting your partner is sometimes the plan (Pollen Puff,
 * Beat Up on Justified). The same targets glow on the field above and can be
 * tapped there. Keys: the arrows walk, A aims, B goes back
 * (`useDoublesTurn.onAimAction`).
 *
 * `variant`: `touch` fills a phone's bottom screen; `hud` takes the moves'
 * place in a desktop's HUD strip — the field above stays in view, and the
 * message beside it asks the question.
 */
export function DsTargetPicker({ aiming, field, onAim, onCancel, moveMeta, targetOf, variant = 'touch' }) {
    const { t } = useTranslation();
    if (!aiming) return null;
    const meta = moveMeta(aiming.move?.name);
    const focused = aiming.options[aiming.focus]?.loc;

    const cell = (loc) => {
        const option = aiming.options.find((o) => o.loc === loc) || null;
        const side = loc > 0 ? 'theirs' : 'mine';
        const slot = Math.abs(loc) === 1 ? 'a' : 'b';
        const mon = option?.mon || field?.[side]?.slots?.[slot] || null;
        if (!mon) return <li key={loc} className="dbl-target is-empty" aria-hidden="true" />;
        const live = Boolean(option?.live);
        const icon = getBattleIcon(mon.transformedInto || mon.species);
        const reading = live && side === 'theirs' && meta?.type
            ? moveMatchup({ moveType: meta.type, category: meta.category, target: targetOf(mon) })
            : null;
        const pct = mon.fainted ? 0 : Math.max(0, Math.min(100, mon.hp?.pct ?? 100));
        const note = option?.self ? t('challenge.doubles.self') : option?.ally ? t('challenge.doubles.partner') : null;
        return (
            <li key={loc} className={`dbl-target is-${side === 'theirs' ? 'foe' : 'mine'}`}>
                <button
                    type="button"
                    className={`bw-party__card ${loc === focused ? 'is-picked' : ''} ${mon.fainted ? 'is-fainted' : ''}`}
                    style={{ '--type': typeColors[String(targetOf(mon)?.types?.[0] || '').toLowerCase()] || 'var(--hud-edge)' }}
                    disabled={!live}
                    aria-pressed={loc === focused}
                    aria-label={[mon.species, note, reading && reading.tone !== 'neutral' ? t(`challenge.command.matchup.${reading.tone}`) : null].filter(Boolean).join(', ')}
                    onClick={() => onAim(loc)}
                >
                    <span className="bw-party__art" aria-hidden="true">
                        {icon.url && <img src={icon.url} alt="" width={40} height={30} decoding="async" draggable="false" onError={(e) => handleBattleSpriteError(e, mon.species)} />}
                    </span>
                    <span className="bw-party__name">
                        <span className="bw-party__species">{mon.species}</span>
                    </span>
                    <span className="bw-party__bar" aria-hidden="true">
                        <span className="bw-party__hp-mark">HP</span>
                        <span className="bw-card__hp">
                            <span className={`ds-partymon__fill is-${hpTone(pct)}`} style={{ '--hp': pct / 100 }} />
                        </span>
                    </span>
                    <span className="dbl-target__read">
                        {reading && reading.tone !== 'neutral' && (
                            <span className={`bw-eff is-${reading.tone}`}>
                                <span className="bw-eff__word">{t(`challenge.command.matchup.${reading.tone}`)}</span>
                                <span className="bw-eff__figure" aria-hidden="true">{multiplierLabel(reading.multiplier)}</span>
                            </span>
                        )}
                        {note && live && <span className={`dbl-target__note ${option.ally ? 'is-warn' : ''}`}>{note}</span>}
                    </span>
                </button>
            </li>
        );
    };

    return (
        <div className={`dbl-aim is-${variant} ${variant === 'touch' ? 'bw-touch is-moves' : ''}`} role="group" aria-label={t('challenge.doubles.aimTitle', { move: aiming.move?.name || '' })}>
            <p className="dbl-aim__title">
                <span className="dbl-aim__move" style={meta?.type ? { '--type': typeColors[meta.type] } : undefined}>{aiming.move?.name}</span>
                <span>{t('challenge.doubles.aimPrompt')}</span>
            </p>
            <ul className="dbl-aim__grid">{GRID.map(cell)}</ul>
            {variant === 'hud' ? (
                // The strip's edge column, where the flag stands beside the commands.
                <button type="button" className="bw-flag dbl-aim__back" onClick={onCancel} aria-label={t('challenge.command.back')} title={t('challenge.command.back')}>
                    <ChevronLeft aria-hidden="true" />
                </button>
            ) : (
                <div className="bw-moves__foot">
                    <button type="button" className="bw-cancel" onClick={onCancel}>{t('challenge.command.back')}</button>
                </div>
            )}
        </div>
    );
}

export default DsTargetPicker;
