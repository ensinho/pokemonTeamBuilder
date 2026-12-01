import React, { useState } from 'react';
import { FluidMascotLoader } from '../mascot/FluidMascotLoader';
import { useMascotStore } from '../../store/useMascotStore';
import { useTranslation } from '../../hooks/useTranslation';
import '../../styles/mascot-loader-lab.css';

const PROPOSALS = [
    { id: 'shadowPeek', tagKey: 'proposal1', titleKey: 'shadowPeekTitle', descKey: 'shadowPeekDesc', captionKey: 'shadowPeekCaption', shortKey: 'shadowPeekShort' },
    { id: 'shadowLurk', tagKey: 'proposal2', titleKey: 'shadowLurkTitle', descKey: 'shadowLurkDesc', captionKey: 'shadowLurkCaption', shortKey: 'shadowLurkShort' },
    { id: 'ghostPhase', tagKey: 'proposal3', titleKey: 'ghostPhaseTitle', descKey: 'ghostPhaseDesc', captionKey: 'ghostPhaseCaption', shortKey: 'ghostPhaseShort' },
];

/**
 * Preview lab for the fluid shadow/ghost mascot loading animations (/carregando).
 * Inspired by gymranks.app/carregando: clean stage, normal vs. 3x slow motion,
 * side-by-side or solo focus, plus 3D Bot / Line and Page / Inline toggles.
 */
export function LoadingPreviewView() {
    const { t } = useTranslation();
    const defaultForm = useMascotStore((s) => (s.prefs.form === 'line' ? 'line' : 'bot'));
    const [mode, setMode] = useState('all');
    const [form, setForm] = useState(defaultForm);
    const [size, setSize] = useState('page');
    const [slowMo, setSlowMo] = useState(false);

    const activeProposal = PROPOSALS.find((p) => p.id === mode);

    return (
        <section className="loader-lab" aria-label={t('mascot.loaderLab.title')}>
            <header className="loader-lab__header">
                <span className="loader-lab__eyebrow">{t('mascot.loaderLab.eyebrow')}</span>
                <h1 className="loader-lab__title">{t('mascot.loaderLab.title')}</h1>
                <p className="loader-lab__sub">{t('mascot.loaderLab.subtitle')}</p>
            </header>

            <div className="loader-lab__controls">
                <button
                    type="button"
                    className="btn btn-secondary"
                    aria-pressed={slowMo}
                    onClick={() => setSlowMo((s) => !s)}
                >
                    {slowMo ? t('mascot.loaderLab.normalSpeed') : t('mascot.loaderLab.slowMotion')}
                </button>

                <div className="segmented segmented--quiet segmented--sm" role="group" aria-label={t('mascot.loaderLab.viewLabel')}>
                    <button
                        type="button"
                        className="segmented__item"
                        aria-pressed={mode === 'all'}
                        onClick={() => setMode('all')}
                    >
                        {t('mascot.loaderLab.all')}
                    </button>
                    {PROPOSALS.map((p) => (
                        <button
                            key={p.id}
                            type="button"
                            className="segmented__item"
                            aria-pressed={mode === p.id}
                            onClick={() => setMode(p.id)}
                        >
                            {t(`mascot.loaderLab.${p.shortKey}`)}
                        </button>
                    ))}
                </div>

                <div className="segmented segmented--quiet segmented--sm" role="group" aria-label={t('mascot.loaderLab.formLabel')}>
                    <button
                        type="button"
                        className="segmented__item"
                        aria-pressed={form === 'bot'}
                        onClick={() => setForm('bot')}
                    >
                        {t('mascot.loaderLab.formBot')}
                    </button>
                    <button
                        type="button"
                        className="segmented__item"
                        aria-pressed={form === 'line'}
                        onClick={() => setForm('line')}
                    >
                        {t('mascot.loaderLab.formLine')}
                    </button>
                </div>

                <div className="segmented segmented--quiet segmented--sm" role="group" aria-label={t('mascot.loaderLab.sizeLabel')}>
                    <button
                        type="button"
                        className="segmented__item"
                        aria-pressed={size === 'page'}
                        onClick={() => setSize('page')}
                    >
                        {t('mascot.loaderLab.sizePage')}
                    </button>
                    <button
                        type="button"
                        className="segmented__item"
                        aria-pressed={size === 'inline'}
                        onClick={() => setSize('inline')}
                    >
                        {t('mascot.loaderLab.sizeInline')}
                    </button>
                </div>
            </div>

            <div className="loader-lab__stage">
                {activeProposal ? (
                    <div className="loader-lab__solo">
                        <FluidMascotLoader
                            variant={activeProposal.id}
                            form={form}
                            size={size}
                            slowMo={slowMo}
                            label={t(`mascot.loaderLab.${activeProposal.captionKey}`)}
                        />
                    </div>
                ) : (
                    <div className="loader-lab__grid">
                        {PROPOSALS.map((p) => (
                            <article key={p.id} className="loader-lab__card">
                                <FluidMascotLoader
                                    variant={p.id}
                                    form={form}
                                    size={size}
                                    slowMo={slowMo}
                                    label={t(`mascot.loaderLab.${p.captionKey}`)}
                                />
                                <div className="loader-lab__card-meta">
                                    <span className="loader-lab__tag">{t(`mascot.loaderLab.${p.tagKey}`)}</span>
                                    <h2 className="loader-lab__card-title">{t(`mascot.loaderLab.${p.titleKey}`)}</h2>
                                    <p className="loader-lab__card-desc">{t(`mascot.loaderLab.${p.descKey}`)}</p>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

export default LoadingPreviewView;
