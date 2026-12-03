import React, { useState } from 'react';

import { Mascot } from '../Mascot';
import { useTranslation } from '../../hooks/useTranslation';
import { readLocal, writeLocal } from '../../utils/safeStorage';
import { wrappedSeason, wrappedSeenKey } from '../../utils/wrapped';
import '../../styles/wrapped-invite.css';

const hiddenKey = (year) => `ptb:wrappedInviteHidden:${year}`;

/**
 * The Home's invitation to the year's story, for every trainer (a guest
 * too), only while the season is open (Dec 1 → Jan 15). The mascot holds out
 * a present; once the story was watched to its poster he says "rever". One
 * tap hides it for the season — the story stays at /wrapped.
 */
export function WrappedInvite({ onOpen, now }) {
    const { t } = useTranslation();
    const [{ year, open }] = useState(() => wrappedSeason(now));
    const [hidden, setHidden] = useState(() => readLocal(hiddenKey(year)) === '1');
    if (!open || hidden) return null;
    const seen = readLocal(wrappedSeenKey(year)) === '1';
    return (
        <section className="wrapped-invite" aria-label={t('wrapped.invite.label', { year })}>
            <span className="wrapped-invite__night" aria-hidden="true" />
            <div className="wrapped-invite__mascot" aria-hidden="true">
                <Mascot size="xl" framing="body" mood={seen ? 'radiante' : 'animado'} pose="segurandoPresente" interactive />
            </div>
            <div className="wrapped-invite__copy">
                <p className="wrapped-invite__kicker">Wrapped · {year}</p>
                <h2 className="wrapped-invite__title">{seen ? t('wrapped.invite.titleSeen', { year }) : t('wrapped.invite.title', { year })}</h2>
                <p className="wrapped-invite__line">{t('wrapped.invite.line')}</p>
            </div>
            <div className="wrapped-invite__actions">
                <button type="button" className="btn btn-primary btn-lg" onClick={onOpen}>
                    {seen ? t('wrapped.invite.replay') : t('wrapped.invite.open')}
                </button>
                <button
                    type="button"
                    className="btn btn-ghost btn-sm wrapped-invite__hide"
                    onClick={() => { writeLocal(hiddenKey(year), '1'); setHidden(true); }}
                >
                    {t('wrapped.invite.hide')}
                </button>
            </div>
        </section>
    );
}

export default WrappedInvite;
