import React, { useEffect, useState } from 'react';

import { useTranslation } from '../../hooks/useTranslation';
import { typeColors, typeIcons } from '../../constants/types';
import { getPokemonArtworkSpriteUrl, getPokemonFrontSpriteUrl } from '../../utils/pokemonSprites';
import { pokemonLabel } from '../../utils/wrapped';
import { CHAMPION_IDS } from '../../utils/challengeChampions';

/**
 * One slide of the year (utils/wrapped.js names it and hands its figures).
 *
 * Choreography, the same on every slide: the kicker and the figure arrive
 * together (the figure is the lead: its digits rise out of a mask, the first
 * one furthest, the gaps shrinking), the words under it follow, the detail
 * last; decoration only fades. Nothing waits on anything to be tappable. The
 * resting CSS is the end of the entrance, so reduced motion shows the slide
 * finished.
 */
export function WrappedSlide({ slide, wrapped, titleId }) {
    const { t, language } = useTranslation();
    const fmt = (n) => new Intl.NumberFormat(language === 'pt' ? 'pt-BR' : 'en-US').format(n);
    const d = slide.data || {};
    const s = (key, params) => t(`wrapped.slides.${slide.id}.${key}`, params);

    switch (slide.id) {
        case 'intro':
            return (
                <section className="wr wr--intro">
                    <p className="wr__kicker wr-in" style={{ '--d': 0 }}>{t('wrapped.brand')}</p>
                    <h1 id={titleId} className="wr__headline">
                        <span className="wr-in" style={{ '--d': 60 }}>{s('title')}</span>
                        <Figure value={String(wrapped.year)} className="wr__year" />
                    </h1>
                    <p className="wr__lede wr-in" style={{ '--d': 420 }}>
                        {d.name ? s('hello', { name: d.name }) : s('helloGuest')}
                    </p>
                    <p className="wr__hint wr-fade" style={{ '--d': 900 }}>
                        <span className="wr__hint-touch">{s('hintTouch')}</span>
                        <span className="wr__hint-keys">{s('hintKeys')}</span>
                    </p>
                </section>
            );

        case 'days':
            return (
                <section className="wr">
                    <p className="wr__kicker wr-in" style={{ '--d': 0 }}>{s('kicker')}</p>
                    <h2 id={titleId} className="wr__lead">
                        <Figure value={fmt(d.activeDays)} />
                        <span className="wr__unit wr-in" style={{ '--d': 260 }}>{s('unit')}</span>
                    </h2>
                    {d.tier && <p className="wr__pill wr-in" style={{ '--d': 380 }}>{t(`wrapped.tiers.${d.tier}`)}</p>}
                    <ul className="wr__facts">
                        {d.bestStreak > 0 && (
                            <li className="wr-in" style={{ '--d': 480 }}>
                                <FlameGlyph />
                                <span>{s('streak', { n: fmt(d.bestStreak) })}</span>
                            </li>
                        )}
                        {d.checkins > 0 && <li className="wr-in" style={{ '--d': 560 }}>{s('checkins', { n: fmt(d.checkins) })}</li>}
                    </ul>
                </section>
            );

        case 'champion': {
            // Only the champions beaten this year: a slide never shows a zero.
            const beaten = CHAMPION_IDS.filter((id) => d.winsBy[id] > 0);
            const total = Math.max(1, ...beaten.map((id) => d.winsBy[id]));
            return (
                <section className="wr">
                    <p className="wr__kicker wr-in" style={{ '--d': 0 }}>{s('kicker')}</p>
                    <h2 id={titleId} className="wr__lead is-gold">
                        <Figure value={fmt(d.wins)} />
                        <span className="wr__unit wr-in" style={{ '--d': 260 }}>{s('unit')}</span>
                    </h2>
                    <div className="wr__versus wr-in" style={{ '--d': 400 }}>
                        {beaten.map((id) => (
                            <div key={id} className="wr__versus-row">
                                <span className="wr__versus-name">{t(`wrapped.champions.${id}`)}</span>
                                <span className="wr__versus-track">
                                    <i className="wr-grow" style={{ '--d': 520, transform: `scaleX(${d.winsBy[id] / total})` }} />
                                </span>
                                <span className="wr__versus-n">{fmt(d.winsBy[id])}</span>
                            </div>
                        ))}
                    </div>
                    {d.flawless > 0 && <p className="wr__detail wr-in" style={{ '--d': 620 }}>{s('flawless', { n: fmt(d.flawless) })}</p>}
                </section>
            );
        }

        case 'games': {
            const tiles = [
                ['puzzleWins', d.puzzleWins],
                ['quizzes', d.quizzes],
                ['fullDays', d.fullDays],
            ].filter(([, n]) => n > 0);
            return (
                <section className="wr">
                    <p className="wr__kicker wr-in" style={{ '--d': 0 }}>{s('kicker')}</p>
                    <h2 id={titleId} className="wr__title wr-in" style={{ '--d': 60 }}>{s('title')}</h2>
                    <ul className="wr__belt">
                        {tiles.map(([key, n], i) => (
                            <li key={key} className="wr__belt-item wr-in" style={{ '--d': 180 + [0, 90, 160][i] }}>
                                <BallGlyph />
                                <span className="wr__belt-n">{fmt(n)}</span>
                                <span className="wr__belt-label">{s(key)}</span>
                            </li>
                        ))}
                    </ul>
                    {d.perfectQuizzes > 0 && <p className="wr__detail wr-in" style={{ '--d': 520 }}>{s('perfect', { n: fmt(d.perfectQuizzes) })}</p>}
                </section>
            );
        }

        case 'teams':
            return (
                <section className="wr">
                    <p className="wr__kicker wr-in" style={{ '--d': 0 }}>{s('kicker')}</p>
                    <h2 id={titleId} className="wr__lead">
                        <Figure value={fmt(d.teams)} />
                        <span className="wr__unit wr-in" style={{ '--d': 260 }}>{s('unit')}</span>
                    </h2>
                    <ul className="wr__facts">
                        {d.favorites > 0 && <li className="wr-in" style={{ '--d': 420 }}>{s('favorites', { n: fmt(d.favorites) })}</li>}
                        {d.battles > 0 && <li className="wr-in" style={{ '--d': 500 }}>{s('battles', { n: fmt(d.battles) })}</li>}
                    </ul>
                </section>
            );

        case 'pokemon':
            return <PokemonSlide slide={slide} titleId={titleId} s={s} fmt={fmt} t={t} />;

        case 'type': {
            const name = t(`types.${d.type}`, { defaultValue: d.type });
            return (
                <section className="wr wr--type" style={{ '--wr-type': typeColors[d.type] }}>
                    <span className="wr__flood" aria-hidden="true" />
                    <p className="wr__kicker wr-in" style={{ '--d': 0 }}>{s('kicker')}</p>
                    <div className="wr__type-mark wr-pop" style={{ '--d': 200 }}>
                        {typeIcons[d.type] && <img src={typeIcons[d.type]} alt="" width={160} height={160} draggable={false} />}
                    </div>
                    <h2 id={titleId} className="wr__title wr-in" style={{ '--d': 320 }}>{name}</h2>
                    <p className="wr__lede wr-in" style={{ '--d': 440 }}>{s('share', { n: d.share, type: name })}</p>
                    {d.runnerUp && (
                        <p className="wr__detail wr-in" style={{ '--d': 560 }}>
                            {s('runnerUp', { type: t(`types.${d.runnerUp}`, { defaultValue: d.runnerUp }) })}
                        </p>
                    )}
                </section>
            );
        }

        case 'level':
            return (
                <section className="wr">
                    <p className="wr__kicker wr-in" style={{ '--d': 0 }}>{s('kicker')}</p>
                    <h2 id={titleId} className="wr__lead">
                        <span className="wr__level-badge wr-pop" style={{ '--d': 80 }}>
                            <span className="wr__level-label">{s('lv')}</span>
                            <Figure value={String(d.level)} />
                        </span>
                    </h2>
                    {d.badgesTotal > 0 && (
                        <div className="wr__meter wr-in" style={{ '--d': 420 }}>
                            <span className="wr__meter-label">{s('badges', { n: fmt(d.badges), total: fmt(d.badgesTotal) })}</span>
                            <span className="wr__meter-track">
                                <i className="wr-grow" style={{ '--d': 540, transform: `scaleX(${Math.min(1, d.badges / d.badgesTotal)})` }} />
                            </span>
                        </div>
                    )}
                </section>
            );

        case 'archetype': {
            const a = d.archetype;
            return (
                <section className="wr wr--archetype">
                    <div className="wr__art wr-reveal" style={{ '--d': 120 }}>
                        <span className="wr__burst" aria-hidden="true" />
                        <img src={getPokemonArtworkSpriteUrl(a.art)} alt="" width={320} height={320} decoding="async" draggable={false} />
                    </div>
                    <div className="wr__col">
                        <p className="wr__kicker wr-in" style={{ '--d': 0 }}>{s('kicker')}</p>
                        <h2 id={titleId} className="wr__title wr-in" style={{ '--d': 520 }}>{t(`wrapped.archetypes.${a.id}.name`)}</h2>
                        <p className="wr__lede wr-in" style={{ '--d': 640 }}>{t(`wrapped.archetypes.${a.id}.line`)}</p>
                    </div>
                </section>
            );
        }

        default:
            return null;
    }
}

/**
 * "Quem é esse Pokémon?" — the #1 arrives as a silhouette and turns into
 * its artwork (the franchise's device for "not known yet"), then the rest of
 * the top five rise beside it.
 */
function PokemonSlide({ slide, titleId, s, fmt, t }) {
    const [first, ...rest] = slide.data.top;
    const [revealed, setRevealed] = useState(false);
    useEffect(() => {
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (reduce) { setRevealed(true); return undefined; }
        const id = setTimeout(() => setRevealed(true), 1300);
        return () => clearTimeout(id);
    }, []);
    return (
        <section className="wr wr--pokemon">
            <div className={`wr__art wr__art--who${revealed ? ' is-revealed' : ''}`} style={{ '--wr-type': typeColors[first.types[0]] }}>
                <span className="wr__platform" aria-hidden="true" />
                <img src={getPokemonArtworkSpriteUrl(first.id)} alt="" width={320} height={320} decoding="async" draggable={false} />
            </div>
            <div className="wr__col">
                <p className="wr__kicker wr-in" style={{ '--d': 0 }}>{s('kicker')}</p>
                <h2 id={titleId} className="wr__title">
                    <span className={`wr__who${revealed ? ' is-revealed' : ''}`}>
                        <span className="wr__who-q" aria-hidden={revealed}>{s('who')}</span>
                        <span className="wr__who-name" aria-hidden={!revealed}>{pokemonLabel(first.name)}</span>
                    </span>
                </h2>
                {first.teams > 0 && revealed && <p className="wr__lede wr-in" style={{ '--d': 120 }}>{s('inTeams', { n: fmt(first.teams) })}</p>}
                {rest.length > 0 && revealed && (
                    <ol className="wr__top" aria-label={s('rest')} start={2}>
                        {rest.map((p, i) => (
                            <li key={p.id} className="wr-in" style={{ '--d': 240 + [0, 70, 120, 160][i] }}>
                                <span className="wr__top-rank">{i + 2}</span>
                                <img src={getPokemonFrontSpriteUrl(p.id)} alt="" width={56} height={56} loading="lazy" draggable={false} />
                                <span className="wr__top-name">{pokemonLabel(p.name)}</span>
                                {p.types[0] && <span className="wr__top-type" style={{ '--chip': typeColors[p.types[0]] }}>{t(`types.${p.types[0]}`, { defaultValue: p.types[0] })}</span>}
                            </li>
                        ))}
                    </ol>
                )}
            </div>
        </section>
    );
}

/**
 * A figure whose digits rise out of a mask — the first digit first and
 * furthest, the gaps shrinking (a wave, not a metronome). Never a count-up:
 * the number is the number from its first frame.
 */
export function Figure({ value, className = '' }) {
    const chars = String(value).split('');
    let delay = 80;
    let gap = 70;
    return (
        <span className={`wr__figure ${className}`} aria-label={value} role="text">
            {chars.map((ch, i) => {
                const style = { '--d': delay };
                delay += gap;
                gap = Math.max(24, Math.round(gap * 0.72));
                return (
                    <span key={i} className="wr__digit" aria-hidden="true">
                        <span className="wr-digit" style={style}>{ch}</span>
                    </span>
                );
            })}
        </span>
    );
}

const FlameGlyph = () => (
    <svg className="wr__glyph is-gold" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.5-4.5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z" fill="currentColor" />
    </svg>
);
const BallGlyph = () => (
    <svg className="wr__ball" viewBox="0 0 32 32" width="40" height="40" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <path d="M2 16h9M21 16h9" stroke="currentColor" strokeWidth="2.5" />
        <path d="M2.2 14A14 14 0 0 1 29.8 14Z" fill="currentColor" opacity="0.9" />
        <circle cx="16" cy="16" r="4.5" fill="var(--intro-ground)" stroke="currentColor" strokeWidth="2.5" />
    </svg>
);

export default WrappedSlide;
