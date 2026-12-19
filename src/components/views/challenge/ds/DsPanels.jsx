import { useTranslation } from '../../../../hooks/useTranslation';
import { promptSignIn } from '../../../../utils/navigation';
import { resultSeals } from '../../../../utils/battleSeals';
import { SealRibbon } from '../../../SealRibbon';

/** Bottom screen for a guest at the encounter: sign in, and the screen carries on. */
export function DsSignInGate({ championName, onCancel }) {
    const { t } = useTranslation();
    return (
        <div className="ds-panel is-gate">
            <p className="ds-panel__title">{t('challenge.gate.title', { name: championName })}</p>
            <p className="ds-panel__body">{t('challenge.gate.body')}</p>
            <div className="ds-panel__actions">
                <button type="button" className="ds-go" onClick={() => promptSignIn('signIn')}>{t('challenge.gate.signIn')}</button>
                <button type="button" className="ds-cmd is-plain" onClick={() => promptSignIn('signUp')}>{t('challenge.gate.signUp')}</button>
            </div>
            {onCancel && <button type="button" className="bw-cancel" onClick={onCancel}>{t('challenge.command.back')}</button>}
        </div>
    );
}

/**
 * Another champion is waiting: shown in the room to a trainer who has beaten
 * this one and hasn't faced the other today. One press goes; "later" hides it.
 */
export function DsChampionHint({ beatenName, nextName, onGo, onDismiss }) {
    const { t } = useTranslation();
    return (
        <div className="ds-panel" role="status">
            <p className="ds-panel__title">{t('challenge.hint.title', { name: nextName })}</p>
            <p className="ds-panel__body">{t('challenge.hint.body', { beaten: beatenName, name: nextName })}</p>
            <div className="ds-panel__actions">
                <button type="button" className="ds-go" onClick={onGo}>{t('challenge.hint.go', { name: nextName })}</button>
                <button type="button" className="ds-cmd is-plain" onClick={onDismiss}>{t('challenge.hint.later')}</button>
            </div>
        </div>
    );
}

/**
 * Bottom screen after the battle — the peak-end moment: the outcome, the
 * numbers, and the next step: a rematch, sharing it to the forum, or back to
 * the room, where another champion may be waiting (`onBack`). `extras` are
 * the quieter ways on — the battle's comic strip, a friend's duel — as one
 * row under the actions (2026-11-17: they were chips on the bar, cut off on a
 * phone and easy to miss at the moment they matter).
 */
export function DsResult({
    run, stats, onPractice, onShare, onBack, isSharing = false, inputRef, extras = [],
    onRematch = null, next = null, nearMissLine = null,
}) {
    const { t } = useTranslation();
    const won = run.status === 'won';
    // The end pulls the next battle (2026-12-19, F2 · B4): a loss's primary is the
    // rematch itself — same team, one tap — and a win's is the champion still
    // waiting today. The team picker steps down to the quieter row.
    const primary = (!won && onRematch && { label: t('challenge.result.practice'), onClick: onRematch })
        || (won && next && { label: t('challenge.result.next', { name: next.name }), onClick: next.onGo })
        || { label: t('challenge.result.practice'), onClick: onPractice };
    const more = primary.onClick === onPractice
        ? extras
        : [{ id: 'pick', icon: null, label: t(won ? 'challenge.result.practice' : 'challenge.result.otherTeam'), onClick: onPractice }, ...extras];
    const headline = run.practice
        ? t(won ? 'challenge.result.practiceWon' : 'challenge.result.practiceLost')
        : t(`challenge.result.${run.status}`);
    const result = run.result || {};
    const seals = resultSeals(result);
    const figures = [
        ['turns', result.turns],
        ['remaining', result.remaining],
        ['score', result.score],
        ...(!run.practice && stats ? [['streak', stats.streak], ['bestStreak', stats.bestStreak]] : []),
    ].filter(([, value]) => Number.isFinite(value));

    if (inputRef) {
        inputRef.current = {
            onAction: (action) => {
                if (action === 'a') primary.onClick();
                else if (action === 'b') onBack?.();
            },
        };
    }

    return (
        <div className={`ds-panel ds-result ${won ? 'is-won' : 'is-lost'}`}>
            <p className="ds-result__title">{headline}</p>
            <dl className="ds-result__figures">
                {figures.map(([key, value]) => (
                    <div key={key}>
                        <dt>{t(`challenge.result.${key}`)}</dt>
                        <dd>{value}</dd>
                    </div>
                ))}
            </dl>
            {seals.length > 0 && (
                // What the win was like (utils/battleSeals.js): stamped in, one after the other.
                <ul className="ds-result__seals" aria-label={t('challenge.seals.title')}>
                    {seals.map((id, index) => (
                        <li key={id} className="ds-result__seal" style={{ '--i': index }} title={t(`challenge.seals.${id}Desc`)}>
                            <SealRibbon seal={id} />
                            <span>{t(`challenge.seals.${id}`)}</span>
                        </li>
                    ))}
                </ul>
            )}
            {result.place && (
                <p className="ds-result__place">{t('challenge.ranking.placeLine', { place: result.place, board: t(`challenge.ranking.${result.board || 'daily'}`) })}</p>
            )}
            {!won && nearMissLine && <p className="ds-result__near">{nearMissLine}</p>}
            <p className="ds-panel__body">{run.practice ? t('challenge.result.practiceNote') : t('challenge.result.comeBack')}</p>
            <div className={`ds-panel__actions ${onShare ? 'is-three' : ''}`}>
                <button type="button" className="ds-go" onClick={primary.onClick}>{primary.label}</button>
                {onShare && (
                    <button type="button" className="ds-cmd is-share" onClick={onShare} disabled={isSharing}>
                        {isSharing ? '…' : t('challenge.share.button')}
                    </button>
                )}
                <button type="button" className="ds-cmd is-plain" onClick={onBack}>{t('challenge.result.back')}</button>
            </div>
            {more.length > 0 && (
                <div className="ds-result__more">
                    {more.map((extra) => (
                        <button key={extra.id} type="button" className="ds-result__extra" onClick={extra.onClick}>
                            {extra.icon}
                            <span>{extra.label}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
