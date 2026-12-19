import { Link, useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';

import '../../styles/counter-banner.css';
import { typeColors } from '../../constants/types';
import { megaDisplayName, stoneSlug, useMegaStones } from '../../hooks/useMegaStones';
import { useTranslation } from '../../hooks/useTranslation';
import { usePokedexStore } from '../../store/usePokedexStore';
import { challengeLink } from '../../utils/challengeBoards';
import { getPokemonArtworkSpriteUrl } from '../../utils/pokemonSprites';
import { TYPE_MATCH_ANY } from '../../utils/typeFilter';
import { weaknessesOf } from '../../utils/typeMatchups';
import { TypeChip } from '../TypeChip';

/**
 * "Monte contra a Mega do dia" (2026-12-19, F2 · B5): `/builder?counter=<stone>`
 * — from the Home's Mega and from a loss to Steven — opens the builder with
 * the Mega in front: what it is, what hits it hard (utils/typeMatchups.js) —
 * each a toggle on the builder's own type filter, one type at a time — and
 * the way back to the battle, on the board of your own team. Closing it
 * drops the parameter; the filter stays the trainer's to clear.
 */
export function CounterBanner() {
    const { t } = useTranslation();
    const [params, setParams] = useSearchParams();
    const stone = params.get('counter');
    const champion = params.get('vs') || 'steven';
    const stones = useMegaStones({ enabled: Boolean(stone) });
    const selectedTypes = usePokedexStore((s) => s.selectedTypes);
    const mega = stone ? stones[stoneSlug(stone)] : null;
    if (!mega) return null;

    const name = megaDisplayName(mega.form);
    // A champion's name is the same in every language.
    const championName = champion.charAt(0).toUpperCase() + champion.slice(1);
    const weak = weaknessesOf(mega.types);
    // One type at a time, as the phone's builder filters (and the desktop's
    // "Filtrar →"): a tap shows who hits it that way, a second tap lets go.
    const pick = (type) => {
        const { setFilter } = usePokedexStore.getState();
        setFilter('typeMatchMode', TYPE_MATCH_ANY);
        setFilter('selectedTypes', type ? new Set([type]) : new Set());
        if (type) setFilter('searchInput', '');
    };
    const close = () => {
        const next = new URLSearchParams(params);
        next.delete('counter');
        next.delete('vs');
        setParams(next, { replace: true });
    };

    return (
        <section className="counter-banner" style={{ '--counter-tone': typeColors[mega.types[0]] }} aria-labelledby="counter-banner-title">
            <div className="counter-banner__head">
                <img className="counter-banner__art" src={getPokemonArtworkSpriteUrl(mega.spriteId)} alt="" width={96} height={96} decoding="async" />
                <div className="counter-banner__name">
                    <h2 id="counter-banner-title" className="counter-banner__title">{t('builder.counter.title', { name })}</h2>
                    <p className="counter-banner__types">
                        {mega.types.map((type) => <TypeChip key={type} type={type} size="sm" />)}
                    </p>
                </div>
            </div>
            {weak.length > 0 && (
                <div className="counter-banner__weak" role="group" aria-label={t('builder.counter.hitWith')}>
                    <span className="counter-banner__label" aria-hidden="true">{t('builder.counter.hitWith')}</span>
                    {weak.map(({ type, multiplier }) => {
                        const active = selectedTypes.size === 1 && selectedTypes.has(type);
                        return (
                            <button
                                key={type}
                                type="button"
                                className="counter-banner__weak-type"
                                aria-pressed={active}
                                title={t('builder.counter.filterBy', { type: t(`types.${type}`) })}
                                onClick={() => pick(active ? null : type)}
                            >
                                <TypeChip type={type} size="sm" />
                                {multiplier >= 4 && <span className="counter-banner__x4">×4</span>}
                            </button>
                        );
                    })}
                </div>
            )}
            <div className="counter-banner__actions">
                <Link className="btn btn-primary btn-sm" to={challengeLink({ champion, board: 'free' })}>
                    {t('builder.counter.face', { name: championName })}
                </Link>
            </div>
            <button type="button" className="btn btn-ghost btn-icon btn-sm counter-banner__close" onClick={close} aria-label={t('builder.counter.close')}>
                <X aria-hidden="true" />
            </button>
        </section>
    );
}
