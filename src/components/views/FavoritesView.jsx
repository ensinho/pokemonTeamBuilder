import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Archive } from 'lucide-react';
import { AllTeamsView } from './AllTeamsView';
import { FavoritePokemonsView } from './FavoritePokemonsView';
import { PcBoxesView } from './PcBoxesView';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { maxWidthBelow } from '../../constants/breakpoints';
import { usePcBoxesStore } from '../../store/usePcBoxesStore';
import { countBoxedPokemon } from '../../utils/pcBoxes';
import { SavedTeamsIcon, StarsIcon } from '../icons';

/**
 * Combined "Favorites" surface — one sidebar entry hosting three tabs (Teams,
 * Pokémon, and PC Boxes) so the navigation stays lean. The active tab is
 * reflected in the URL (?tab=teams|pokemon|boxes) so it's linkable and
 * survives refresh.
 */
export function FavoritesView({ teamsProps, pokemonProps }) {
    const { t } = useTranslation();
    const isMobile = useMediaQuery(maxWidthBelow('lg'));
    const [params, setParams] = useSearchParams();
    const rawTab = params.get('tab');
    const tab = rawTab === 'pokemon' ? 'pokemon' : rawTab === 'boxes' ? 'boxes' : 'teams';
    useDocumentMeta({
        title: tab === 'pokemon' ? t('favorites.title') : tab === 'boxes' ? t('pcBoxes.title') : t('nav.favorites'),
    });

    const selectTab = (next) => {
        setParams(next === 'teams' ? {} : { tab: next }, { replace: true });
    };

    const teamCount = teamsProps?.teams?.length ?? 0;
    const pokemonCount = pokemonProps?.favoritePokemons?.size ?? 0;
    const boxedCount = usePcBoxesStore((s) => countBoxedPokemon(s.data));

    // One control at every width: the shared segmented, counts as badges. The
    // desktop used hand-rolled pills that spent the view's single accent as a
    // solid primary fill on what is only a filter (2026-10-06: unified).
    const tabs = [
        { id: 'teams', icon: <SavedTeamsIcon className="w-4 h-4 shrink-0" />, label: isMobile ? t('favorites.tabTeamsShort') : t('nav.savedTeams'), count: teamCount },
        { id: 'pokemon', icon: <StarsIcon className="w-4 h-4 shrink-0" />, label: isMobile ? t('favorites.tabPokemonShort') : t('favorites.tabFavorites'), count: pokemonCount },
        { id: 'boxes', icon: <Archive className="w-4 h-4 shrink-0" />, label: isMobile ? t('favorites.tabBoxesShort') : t('favorites.tabBoxes'), count: boxedCount },
    ];

    return (
        <div className="flex flex-col gap-3">
            <div
                className={`segmented ${isMobile ? 'segmented--lg segmented--block' : 'self-start'}`}
                role="tablist"
                aria-label={t('favorites.title')}
            >
                {tabs.map(({ id, icon, label, count }) => (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={tab === id}
                        onClick={() => selectTab(id)}
                        className="segmented__item"
                    >
                        {!isMobile && <span aria-hidden="true">{icon}</span>}
                        {label}
                        <span className="count-badge">{count}</span>
                    </button>
                ))}
            </div>

            {tab === 'teams' && <AllTeamsView {...teamsProps} />}
            {tab === 'pokemon' && <FavoritePokemonsView {...pokemonProps} />}
            {tab === 'boxes' && <PcBoxesView onAddToTeam={pokemonProps?.onAddToTeam} />}
        </div>
    );
}
