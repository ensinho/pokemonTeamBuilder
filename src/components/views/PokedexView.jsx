import React, { useCallback, useDeferredValue, useEffect, useState, useMemo, useRef } from 'react';
import { MascotCompanion } from '../MascotCompanion';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from '../../hooks/useTranslation';
import { Search, Star, X, SlidersHorizontal, Eye, Gamepad2 } from 'lucide-react';

import '../../styles/team-builder-view.css';
import '../../styles/pokemon-card.css';
import '../../styles/pokedex-view.css';
import { typeColors, typeIcons } from '../../constants/types';
import { EmptyState } from '../EmptyState';
import { LoadError } from '../LoadError';
import { BottomSheet } from '../BottomSheet';
import { Sprite } from '../Sprite';
import { PokeballIcon, StarIcon } from '../icons';
import { GameFilterChip, GamePickerModal } from '../GameCover';
import { TypeMatchToggle } from '../TypeMatchToggle';
import { PokedexFloatDock } from '../pokedex/PokedexFloatDock';
import { PokedexSpotlightModal } from '../pokedex/PokedexSpotlightModal';
import { getPokemonDisplaySprite, getPokemonArtworkSpriteUrl } from '../../utils/pokemonSprites';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { useScrollRestoration } from '../../hooks/useScrollRestoration';
import { usePokedexStore } from '../../store/usePokedexStore';
import { useDexTrackerStore } from '../../store/useDexTrackerStore';
import { useAuthStore } from '../../store/useAuthStore';
import { countDexProgress, dexKeyForGame, getDexStatus, matchesDexFilter } from '../../utils/dexTracker';
import { Loader } from '../Loader';
import { navigateWithHero } from '../../utils/heroTransition';
import { useReplaceSearchParams } from '../../hooks/useUrlParam';
import { usePokedexPeek } from '../../hooks/usePokedexPeek';
import { useShinyBurst } from '../../hooks/useShinyBurst';
import {
    DEFAULT_POKEDEX_FILTERS,
    filtersFromParams,
    filtersFromStore,
    hasPokedexFilterParams,
    storePatchForFilters,
    writeFilterParams,
} from '../../utils/pokedexUrlFilters';

// ---------------------------------------------------------------------------
// Cards. Each is a real link to the Pokémon's page (Cmd/middle-click open a tab,
// long-press offers the link), and the favourite star is its own control beside
// the link — positioned over the card's corner, never nested inside it
// (pokedex-view.css). An unmodified primary click is intercepted so the sprite
// can travel into the detail hero (utils/heroTransition.js).
//
// Both are memoised with stable props: before, every card re-rendered on every
// reveal of the next page (an inline click handler per render), which is where
// the long frames scrolling the desktop grid came from.
// ---------------------------------------------------------------------------

const DETAIL_STATE = { from: '/pokedex' };
const COLS_STORAGE_KEY = 'ptb:pokedexCols';
const COL_STEPS = [4, 6, 8];

const readStoredCols = () => {
    try {
        const raw = Number(window.localStorage.getItem(COLS_STORAGE_KEY));
        return COL_STEPS.includes(raw) ? raw : 6;
    } catch {
        return 6;
    }
};

const isPlainClick = (event) => !event.defaultPrevented
    && event.button === 0
    && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

function PokedexStar({ pokemon, isFavorite, onToggle, className, iconClassName, burst = false, t }) {
    const shiny = useShinyBurst();
    const label = t(isFavorite ? 'pokedex.removeFavoriteAria' : 'pokedex.addFavoriteAria', { name: pokemon.name });
    return (
        <button
            type="button"
            onClick={() => {
                // Starring earns the sparkle; un-starring does not.
                if (burst && !isFavorite) shiny.fire();
                onToggle(pokemon.id);
            }}
            className={`${className} pokedex-card-cell__star ${isFavorite ? 'is-active' : ''} ${shiny.isBursting ? 'is-bursting' : ''}`}
            aria-label={label}
            title={label}
        >
            <StarIcon className={iconClassName} isFavorite={isFavorite} color="currentColor" />
            {burst && shiny.burst}
        </button>
    );
}

function PokedexDexStatusBtn({ pokemon, status, onCycle, className, burst = false, t }) {
    const shiny = useShinyBurst();
    const label = status === 'caught'
        ? t('dexTracker.caughtAria', { name: pokemon.name })
        : status === 'seen'
            ? t('dexTracker.seenAria', { name: pokemon.name })
            : t('dexTracker.unseenAria', { name: pokemon.name });
    return (
        <button
            type="button"
            onClick={() => {
                // Sparkle when cycling from seen -> caught (a real catch!).
                if (burst && status === 'seen') shiny.fire();
                onCycle(pokemon.id);
            }}
            className={`pokedex-card-cell__dex is-${status} ${className} ${shiny.isBursting ? 'is-bursting' : ''}`}
            aria-label={label}
            title={label}
        >
            {status === 'seen'
                ? <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                : <PokeballIcon className="h-3.5 w-3.5" aria-hidden="true" />}
            {burst && shiny.burst}
        </button>
    );
}

const MobilePokedexPokemonCard = React.memo(function MobilePokedexPokemonCard({
    pokemon,
    onOpen,
    isFavorite,
    onToggleFavorite,
    dexStatus,
    onCycleDexStatus,
    lastRef,
    t,
}) {
    return (
        <div ref={lastRef} className={`pokedex-card-cell pokedex-card-cell--mobile ${dexStatus !== 'none' ? `is-dex-${dexStatus}` : ''}`}>
            <Link
                to={`/pokemon/${pokemon.id}`}
                state={DETAIL_STATE}
                onClick={(event) => onOpen(event, pokemon)}
                className="team-builder-mobile-card"
            >
                {/* Types only. Id, types and the favourite star on one row needed
                    98px of a 98px card at 390px wide — and more than a 360px phone
                    has — so something was always cut: first the second type icon,
                    then the id. The star sits on the sprite's corner and the number
                    beside the name now (Enzo's call), so this row has nothing to fight. */}
                <div className="flex items-center gap-1">
                    {(pokemon.types || []).map((type) => (
                        <img
                            key={type}
                            src={typeIcons[type]}
                            alt={t(`types.${type}`)}
                            className="h-4 w-4 rounded-full"
                        />
                    ))}
                </div>

                <div className="team-builder-mobile-card__media" data-hero-source={pokemon.id}>
                    <div className="mx-auto aspect-square w-full max-w-[84px]">
                        <Sprite src={getPokemonDisplaySprite(pokemon)} artworkSrc={getPokemonArtworkSpriteUrl(pokemon.id)} alt="" className="h-full w-full" />
                    </div>
                </div>

                {/* Name left, number right. The name is what people read, so it
                    is the one that gives way when a long name meets a narrow card;
                    the number never truncates. No leading zeros here — right-aligned
                    numbers already line up at their edge, and "#0005" spent 18px a
                    name could use. */}
                <div className="flex items-baseline justify-between gap-1">
                    <p className="team-builder-mobile-card__name min-w-0 font-bold capitalize">
                        {pokemon.name}
                    </p>
                    <span className="shrink-0 font-mono text-2xs font-semibold tabular-nums text-muted select-none">
                        #{pokemon.id}
                    </span>
                </div>
            </Link>
            <PokedexDexStatusBtn
                pokemon={pokemon}
                status={dexStatus}
                onCycle={onCycleDexStatus}
                className="pokedex-card-cell__dex--mobile"
                t={t}
            />
            <PokedexStar
                pokemon={pokemon}
                isFavorite={isFavorite}
                onToggle={onToggleFavorite}
                className="team-builder-mobile-card__favorite team-builder-mobile-card__favorite--overlay"
                iconClassName="w-3.5 h-3.5"
                t={t}
            />
        </div>
    );
});

// The desktop card: PokemonCard's look (pokemon-card.css), minus the Builder's
// picker machinery and with the star moved out of the link.
const PokedexDesktopCard = React.memo(function PokedexDesktopCard({
    pokemon,
    onOpen,
    isFavorite,
    onToggleFavorite,
    dexStatus,
    onCycleDexStatus,
    lastRef,
    t,
}) {
    return (
        <div ref={lastRef} className={`pokedex-card-cell pokedex-card-cell--desktop ${dexStatus !== 'none' ? `is-dex-${dexStatus}` : ''}`}>
            <Link
                to={`/pokemon/${pokemon.id}`}
                state={DETAIL_STATE}
                onClick={(event) => onOpen(event, pokemon)}
                className="pokemon-card group"
                // --card-type: the first type's colour, for the sprite's platform
                // and the hover edge (pokemon-card.css) — this card has its own
                // markup, so it has to say it too.
                style={typeColors[pokemon.types?.[0]] ? { '--card-type': typeColors[pokemon.types[0]] } : undefined}
            >
                <div className="pokemon-card__topbar">
                    <div className="pokemon-card__types">
                        <span className="pokemon-card__dex-number">
                            #{String(pokemon.id).padStart(4, '0')}
                        </span>
                        {(pokemon.types || []).map((type) => (
                            <img
                                key={type}
                                src={typeIcons[type]}
                                alt={t(`types.${type}`)}
                                className="pokemon-card__type-icon"
                            />
                        ))}
                    </div>
                    {/* Holds the star's place in the row; the star itself is a
                        sibling of the link, positioned over this slot. */}
                    <span className="pokemon-card__favorite pokedex-card-cell__slot" aria-hidden="true" />
                </div>
                <div className="pokemon-card__media" data-hero-source={pokemon.id}>
                    <Sprite src={getPokemonDisplaySprite(pokemon)} artworkSrc={getPokemonArtworkSpriteUrl(pokemon.id)} alt="" className="w-full h-full" />
                </div>
                <p className="pokemon-card__name">{pokemon.name}</p>
            </Link>
            <PokedexDexStatusBtn
                pokemon={pokemon}
                status={dexStatus}
                onCycle={onCycleDexStatus}
                className="pokedex-card-cell__dex--desktop"
                burst
                t={t}
            />
            <PokedexStar
                pokemon={pokemon}
                isFavorite={isFavorite}
                onToggle={onToggleFavorite}
                className="pokemon-card__favorite"
                iconClassName="w-4 h-4"
                burst
                t={t}
            />
        </div>
    );
});

// The grid, memoised and fed a deferred list: typing in the search stays
// instant (the input is urgent), and the grid catches up in an interruptible
// render instead of blocking the next keystroke.
const PokedexGrid = React.memo(function PokedexGrid({ pokemons, mobile, favoritePokemons, dexData, dexGameKey, onOpen, onToggleFavorite, onCycleDexStatus, lastRef, t }) {
    const Card = mobile ? MobilePokedexPokemonCard : PokedexDesktopCard;
    return pokemons.map((pokemon, index) => (
        <Card
            key={pokemon.id}
            pokemon={pokemon}
            onOpen={onOpen}
            isFavorite={favoritePokemons.has(pokemon.id)}
            onToggleFavorite={onToggleFavorite}
            dexStatus={getDexStatus(dexData, dexGameKey, pokemon.id)}
            onCycleDexStatus={onCycleDexStatus}
            lastRef={index === pokemons.length - 1 ? lastRef : null}
            t={t}
        />
    ));
});

// ---------------------------------------------------------------------------
// Filters <-> URL. The Pokédex filters live in its store (the Builder and the
// detail screen read it), and are mirrored to `?q=&gen=&game=&types=&match=&fav=`
// so Back, a refresh and a shared link all reopen the same list. The store's
// list signature — and with it the remembered reveal depth and scroll offset —
// is untouched by the mirror.
// ---------------------------------------------------------------------------

const KNOWN_TYPES = new Set(Object.keys(typeColors));

const applyFiltersToStore = (filters) => {
    const patch = storePatchForFilters(usePokedexStore.getState(), filters);
    if (Object.keys(patch).length) usePokedexStore.setState(patch);
};

function usePokedexUrlSync(storeFilterDeps) {
    const [searchParams] = useSearchParams();
    const writeParams = useReplaceSearchParams();
    const paramsKey = searchParams.toString();
    // Queries this view wrote that the (transitioned) router has not echoed yet;
    // an echo must not overwrite what the user changed since.
    const pending = useRef([]);
    const isFirstRun = useRef(true);

    // URL -> store: on arrival, and on Back/Forward or a link while open.
    useEffect(() => {
        const firstRun = isFirstRun.current;
        isFirstRun.current = false;
        const index = pending.current.indexOf(paramsKey);
        if (index !== -1) {
            pending.current = pending.current.slice(index + 1);
            return;
        }
        pending.current = [];
        const params = new URLSearchParams(paramsKey);
        // A bare /pokedex on arrival (the nav link, the detail page's back
        // button) keeps the filters the session already has; the effect below
        // then writes them into the URL.
        if (firstRun && !hasPokedexFilterParams(params)) return;
        applyFiltersToStore(filtersFromParams(params, KNOWN_TYPES));
    }, [paramsKey]);

    // Store -> URL, replacing the entry: filtering is not a step Back should walk.
    useEffect(() => {
        const filters = filtersFromStore(usePokedexStore.getState());
        const written = writeParams((params) => writeFilterParams(params, filters));
        if (written !== null) pending.current.push(written);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, storeFilterDeps);
}

export function PokedexView({
    pokemons,
    lastPokemonElementRef,
    isFetchingMore,
    searchInput,
    setSearchInput,
    selectedTypes,
    handleTypeSelection,
    typeMatchMode,
    setTypeMatchMode,
    selectedGeneration,
    setSelectedGeneration,
    generations,
    games = [],
    selectedGame,
    setSelectedGame,
    isInitialLoading,
    listSignature = '',
    favoritePokemons,
    onToggleFavoritePokemon,
    showOnlyFavorites,
    setShowOnlyFavorites,
}) {
    const { t, language } = useTranslation();
    useDocumentMeta({
        title: 'Pokédex',
        description: 'Browse every Pokémon with stats, types, abilities, and forms across every generation and game.',
        path: '/pokedex',
    });
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const pokemonQueryParam = searchParams.get('pokemon');
    const setBrowseSequence = usePokedexStore((s) => s.setBrowseSequence);
    const allFilteredPokemons = usePokedexStore((s) => s.filteredPokemons);
    const filteredTotal = allFilteredPokemons.length;
    const loadFailed = usePokedexStore((s) => s.loadFailed);
    const fetchInitial = usePokedexStore((s) => s.fetchInitial);
    const retryIndex = useCallback(() => fetchInitial(true), [fetchInitial]);
    const userId = useAuthStore((s) => s.userId);
    const dexData = useDexTrackerStore((s) => s.data);
    const hydrateDexTracker = useDexTrackerStore((s) => s.hydrateForUser);
    const cycleDexPokemon = useDexTrackerStore((s) => s.cyclePokemon);

    useEffect(() => {
        if (userId) hydrateDexTracker(userId);
    }, [userId, hydrateDexTracker]);

    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
    const [isGamePickerOpen, setIsGamePickerOpen] = useState(false);
    const [isFiltersOpen, setIsFiltersOpen] = useState(false);
    const [dexFilter, setDexFilter] = useState('all'); // 'all' | 'caught' | 'seen' | 'missing'
    const [desktopCols, setDesktopCols] = useState(readStoredCols);
    const { pokemon: spotlightPokemon, open: openSpotlight, step: stepSpotlight, close: closeSpotlight } = usePokedexPeek({ isMobile });

    const cycleDesktopCols = useCallback(() => {
        setDesktopCols((prev) => {
            const next = COL_STEPS[(COL_STEPS.indexOf(prev) + 1) % COL_STEPS.length];
            try { window.localStorage.setItem(COLS_STORAGE_KEY, String(next)); } catch { /* ignore */ }
            return next;
        });
    }, []);

    const dexGameKey = dexKeyForGame(selectedGame);
    const currentGameObj = useMemo(
        () => (selectedGame && selectedGame !== 'all' ? games.find((g) => g.key === selectedGame) || null : null),
        [games, selectedGame],
    );
    const dexRosterIds = useMemo(() => {
        if (currentGameObj?.pokemonIds?.length) return new Set(currentGameObj.pokemonIds);
        return new Set(allFilteredPokemons.filter((p) => !p.isForm).map((p) => p.id));
    }, [currentGameObj, allFilteredPokemons]);
    const dexProgress = useMemo(
        () => countDexProgress(dexData, dexGameKey, dexRosterIds),
        [dexData, dexGameKey, dexRosterIds],
    );

    const handleCycleDexStatus = useCallback((pokemonId) => {
        cycleDexPokemon(dexGameKey, pokemonId, userId);
    }, [cycleDexPokemon, dexGameKey, userId]);

    const isListed = useCallback((pokemon) => {
        if (showOnlyFavorites && !favoritePokemons.has(Number(pokemon.id))) return false;
        return dexFilter === 'all' || matchesDexFilter(getDexStatus(dexData, dexGameKey, pokemon.id), dexFilter);
    }, [showOnlyFavorites, favoritePokemons, dexFilter, dexData, dexGameKey]);
    const displayedPokemons = useMemo(
        () => (dexFilter === 'all' ? pokemons : allFilteredPokemons).filter(isListed),
        [pokemons, allFilteredPokemons, dexFilter, isListed],
    );
    // The open card walks the whole filtered list, not only the pages the grid
    // has revealed: a link can open a Pokémon far below the first of them.
    const isSpotlightOpen = Boolean(spotlightPokemon);
    const spotlightList = useMemo(
        () => (isSpotlightOpen ? allFilteredPokemons.filter(isListed) : []),
        [isSpotlightOpen, allFilteredPokemons, isListed],
    );
    // What the grid draws: one render behind while the user types (see PokedexGrid).
    const gridPokemons = useDeferredValue(displayedPokemons);

    usePokedexUrlSync([searchInput, selectedGeneration, selectedGame, selectedTypes, typeMatchMode, showOnlyFavorites]);

    // Opening a Pokémon leaves this page and comes back through a fresh render,
    // so the browser has nothing to restore — put the user back where they were
    // instead of at the top of 1025 Pokémon. Both mobile and desktop now scroll
    // the app shell cleanly.
    useScrollRestoration(listSignature, {
        ready: !isInitialLoading && gridPokemons.length > 0,
    });

    // Count of active filters (excluding search + favorites, which stay inline) —
    // drives the badge on the mobile "Filtros" button.
    const activeFilterCount = selectedTypes.size
        + (selectedGeneration && selectedGeneration !== 'all' ? 1 : 0)
        + (selectedGame && selectedGame !== 'all' ? 1 : 0);

    // Detect mobile view size
    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 1024);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Backward-compat: old deep links used /pokedex?pokemon=<id|name> to open an
    // inline panel. Details now live on their own page — redirect those links there.
    useEffect(() => {
        if (pokemonQueryParam) {
            navigate(`/pokemon/${pokemonQueryParam}`, { replace: true, state: { from: '/pokedex' } });
        }
    }, [pokemonQueryParam, navigate]);

    // `?q=` (and the other filters) are read by usePokedexUrlSync — `?q=` is
    // also the site search box Google may show under the result for this site
    // (Home's WebSite/SearchAction JSON-LD, seoPages.js).

    // Mobile: clicking a Pokémon navigates straight to its dedicated detail page
    // with the sprite hero transition. Desktop: unmodified primary click opens the
    // Split Quick-Peek Spotlight modal (Cmd/Ctrl/middle click still follows the
    // real <Link> directly to /pokemon/:id).
    const handleOpenCard = useCallback((event, pokemon) => {
        if (!isPlainClick(event) || !pokemon?.id) return;
        event.preventDefault();
        setBrowseSequence(usePokedexStore.getState().filteredPokemons);
        if (!isMobile) {
            openSpotlight(pokemon);
            return;
        }
        // The card's sprite travels into the detail hero (utils/heroTransition.js).
        const source = document.querySelector(`[data-hero-source="${pokemon.id}"]`);
        // The origin carries the filters, so the detail page's back button
        // returns to this exact list.
        const from = `/pokedex${window.location.search}`;
        navigateWithHero(navigate, `/pokemon/${pokemon.id}`, { state: { from } }, source);
    }, [isMobile, navigate, openSpotlight, setBrowseSequence]);

    // AppLayout's toggle is not guaranteed stable; the memoised cards need one
    // that is, or every card re-renders whenever the shell does.
    const toggleFavoriteRef = useRef(onToggleFavoritePokemon);
    useEffect(() => { toggleFavoriteRef.current = onToggleFavoritePokemon; }, [onToggleFavoritePokemon]);
    const handleToggleFavorite = useCallback((id) => toggleFavoriteRef.current?.(id), []);

    const hasActiveFilters = Boolean(searchInput) || showOnlyFavorites || activeFilterCount > 0 || dexFilter !== 'all';
    const clearFilters = useCallback(() => {
        applyFiltersToStore(DEFAULT_POKEDEX_FILTERS);
        setDexFilter('all');
    }, []);

    const dexTrackerBar = (
        <div className="dex-tracker-bar" role="region" aria-label={t('dexTracker.regionLabel')}>
            <div className="dex-tracker-bar__top">
                <button
                    type="button"
                    onClick={() => setIsGamePickerOpen(true)}
                    className="dex-tracker-bar__game"
                    title={t('dexTracker.switchGameHint')}
                >
                    <Gamepad2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate font-bold">{currentGameObj ? currentGameObj.label : t('dexTracker.nationalDex')}</span>
                    <span className="dex-tracker-bar__switch">{t('dexTracker.switchGame')}</span>
                </button>
                <div className="dex-tracker-bar__stats">
                    <span className="dex-tracker-bar__stat is-caught" title={t('dexTracker.caughtLabel')}>
                        <PokeballIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{t('dexTracker.caughtCount', { n: dexProgress.caught, total: dexProgress.total })}</span>
                    </span>
                    <span className="dex-tracker-bar__stat is-seen" title={t('dexTracker.seenLabel')}>
                        <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{t('dexTracker.seenCount', { n: dexProgress.seen, total: dexProgress.total })}</span>
                    </span>
                </div>
            </div>
            <div className="dex-tracker-bar__bottom">
                <div
                    className="dex-tracker-bar__meter"
                    role="progressbar"
                    aria-valuenow={dexProgress.caughtPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={t('dexTracker.progressAria', { pct: dexProgress.caughtPct })}
                >
                    <span className="dex-tracker-bar__seen-fill" style={{ width: `${dexProgress.seenPct}%` }} />
                    <span className="dex-tracker-bar__caught-fill" style={{ width: `${dexProgress.caughtPct}%` }} />
                </div>
                <div className="segmented segmented--quiet segmented--sm dex-tracker-bar__filter" role="group" aria-label={t('dexTracker.filterLabel')}>
                    {[
                        ['all', t('dexTracker.filterAll')],
                        ['caught', t('dexTracker.filterCaught')],
                        ['seen', t('dexTracker.filterSeen')],
                        ['missing', t('dexTracker.filterMissing')],
                    ].map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setDexFilter(key)}
                            aria-pressed={dexFilter === key}
                            className="segmented__item"
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
    // Says why the list is empty, and offers the one way out.
    const emptyState = loadFailed ? (
        <LoadError compact title={t('loadError.pokedex')} onRetry={retryIndex} />
    ) : (
        <EmptyState mascot="search"
            compact
            title={showOnlyFavorites ? t('favorites.noMatchesTitle') : t('pokedex.noPokemonFound')}
            message={showOnlyFavorites ? t('favorites.noMatchesDesc') : t('pokedex.noPokemonFoundDesc')}
            action={hasActiveFilters ? { label: t('common.clearFilters'), onClick: clearFilters } : undefined}
        />
    );

    // --- MOBILE VIEW TEMPLATE ---
    if (isMobile) {
        return (
            <div className="team-builder-mobile space-y-4">
                <section className="pokedex-mobile-filterbar-band">
                    <div className="pokedex-mobile-filterbar">
                        <div className="relative flex-1 min-w-0">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none flex items-center">
                                <Search className="w-4 h-4" />
                            </span>
                            {/* Tell the software keyboard what this field is: a
                                search return key instead of a newline, and no
                                autocapitalise/autocorrect — "pikachu" was being
                                corrected to "Pikachi" mid-search. Kept as
                                type="text" because type="search" would add the
                                browser's own clear button next to ours. */}
                            <input
                                type="text"
                                inputMode="search"
                                enterKeyHint="search"
                                autoCapitalize="none"
                                autoCorrect="off"
                                spellCheck={false}
                                placeholder={t('pokedex.searchPlaceholderShort')}
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                className="team-builder-field w-full pl-9 pr-8"
                                style={{ boxShadow: 'none' }}
                            />
                            {searchInput && (
                                <button
                                    type="button"
                                    onClick={() => setSearchInput('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-fg"
                                    aria-label={t('common.clear')}
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>

                        {/* Favorites stays inline (one tap, high-frequency) */}
                        <button
                            type="button"
                            onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}
                            className={`pokedex-mobile-iconbtn ${showOnlyFavorites ? 'is-active-fav' : ''}`}
                            aria-pressed={showOnlyFavorites}
                            title={showOnlyFavorites ? t('pokedex.favoritesOnly') : t('common.all')}
                        >
                            <Star className={`w-4 h-4 ${showOnlyFavorites ? 'fill-[#FBBF24] text-[#FBBF24]' : ''}`} />
                        </button>

                        {/* Gen · game · types collapse into a bottom sheet */}
                        <button
                            type="button"
                            onClick={() => setIsFiltersOpen(true)}
                            className={`pokedex-mobile-iconbtn ${activeFilterCount > 0 ? 'is-active' : ''}`}
                            aria-label={language === 'pt' ? 'Filtros' : 'Filters'}
                        >
                            <SlidersHorizontal className="w-4 h-4" />
                            {activeFilterCount > 0 && (
                                <span className="pokedex-mobile-iconbtn__badge">{activeFilterCount}</span>
                            )}
                        </button>
                    </div>
                </section>

                {dexTrackerBar}

                {isFiltersOpen && (
                    <BottomSheet onClose={() => setIsFiltersOpen(false)} title={language === 'pt' ? 'Filtros' : 'Filters'}>
                        <div className="space-y-5">
                            <div>
                                <p className="pokedex-sheet-label">{language === 'pt' ? 'Geração' : 'Generation'}</p>
                                <div className="relative w-full">
                                    <select
                                        value={selectedGeneration}
                                        onChange={(e) => setSelectedGeneration(e.target.value)}
                                        className="team-builder-field team-builder-select w-full pr-8 appearance-none capitalize"
                                        aria-label={t('pokedex.genFilterLabel')}
                                        style={{ background: 'none' }}
                                    >
                                        <option value="all">Gen: {language === 'pt' ? 'Todas' : 'All'}</option>
                                        {generations.map((generation) => (
                                            <option key={generation} value={generation} className="capitalize">
                                                {generation.replace('generation-', '').replace('-', ' ').toUpperCase()}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-muted text-2xs">▼</span>
                                </div>
                            </div>

                            <div>
                                <p className="pokedex-sheet-label">{language === 'pt' ? 'Jogo' : 'Game'}</p>
                                {/* Closing the sheet before opening the picker is deliberate:
                                    the sheet is portaled to <body>, so leaving it mounted paints
                                    it over the picker it just opened. */}
                                <GameFilterChip
                                    games={games}
                                    selectedGame={selectedGame}
                                    onOpen={() => { setIsFiltersOpen(false); setIsGamePickerOpen(true); }}
                                    className="w-full"
                                />
                            </div>

                            <div>
                                {/* The switch belongs on the heading, not below the
                                    badges: it changes what picking two of them means. */}
                                <div className="pokedex-sheet-heading-row">
                                    <p className="pokedex-sheet-label">{language === 'pt' ? 'Tipos' : 'Types'}</p>
                                    <TypeMatchToggle
                                        value={typeMatchMode}
                                        onChange={setTypeMatchMode}
                                        className="type-match-toggle--sheet"
                                    />
                                </div>
                                <div className="pokedex-sheet-types">
                                    {Object.keys(typeColors).map((type) => {
                                        const isActive = selectedTypes.has(type);
                                        return (
                                            <button
                                                key={type}
                                                type="button"
                                                onClick={() => handleTypeSelection(type)}
                                                className={`pokedex-mobile-type-badge ${isActive ? 'is-active' : ''}`}
                                                style={{
                                                    '--type-color': typeColors[type],
                                                    backgroundColor: isActive ? typeColors[type] : 'var(--color-surface-raised)',
                                                    borderColor: isActive ? typeColors[type] : 'var(--color-border)',
                                                    color: isActive ? '#fff' : 'var(--color-fg)'
                                                }}
                                                title={type}
                                            >
                                                <img src={typeIcons[type]} alt={type} className="w-3.5 h-3.5 object-contain" />
                                                <span className="text-2xs font-bold capitalize select-none">{type}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <button
                                type="button"
                                className="btn btn-primary w-full"
                                onClick={() => setIsFiltersOpen(false)}
                            >
                                {language === 'pt' ? 'Ver resultados' : 'Show results'}
                            </button>
                        </div>
                    </BottomSheet>
                )}

                {/* No panel: the cards are filled, so they separate from the page
                    on their own. The box that wrapped them spent 34px of width to
                    draw a line around ~1000 cards, and those pixels were exactly
                    what the card header needed to stop clipping its type icons. */}
                <section>
                    {isInitialLoading ? (
                        <div className="flex items-center justify-center py-20">
                            <Loader scene="pokedex" />
                        </div>
                    ) : (
                        <>
                            <div className="pokedex-mobile-grid grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                                <PokedexGrid
                                    mobile
                                    pokemons={gridPokemons}
                                    favoritePokemons={favoritePokemons}
                                    dexData={dexData}
                                    dexGameKey={dexGameKey}
                                    onOpen={handleOpenCard}
                                    onToggleFavorite={handleToggleFavorite}
                                    onCycleDexStatus={handleCycleDexStatus}
                                    lastRef={dexFilter === 'all' ? lastPokemonElementRef : null}
                                    t={t}
                                />
                            </div>

                            {isFetchingMore && (
                                <div className="flex items-center justify-center py-4">
                                    <Loader size="sm" />
                                </div>
                            )}

                            {gridPokemons.length === 0 && (
                                <div className="py-12 text-center">
                                    {emptyState}
                                </div>
                            )}
                        </>
                    )}
                </section>

                <GamePickerModal
                    isOpen={isGamePickerOpen}
                    onClose={() => setIsGamePickerOpen(false)}
                    games={games}
                    selectedGame={selectedGame}
                    onSelectGame={setSelectedGame}
                />
            </div>
        );
    }

    // --- DESKTOP VIEW TEMPLATE (Width >= 1024px) ---
    const selectedGameLabel = selectedGame && selectedGame !== 'all'
        ? (games.find((g) => g.key === selectedGame)?.label || selectedGame)
        : null;
    const hasHeaderChips = selectedTypes.size > 0
        || (selectedGeneration && selectedGeneration !== 'all')
        || Boolean(selectedGameLabel)
        || showOnlyFavorites;
    const currentFromPath = searchParams.toString() ? `/pokedex?${searchParams.toString()}` : '/pokedex';

    return (
        <main className="pokedex-page">
            <header className="pokedex-header">
                <div className="pokedex-header__main">
                    <div className="pokedex-header__lead">
                        <h2 className="pokedex-header__title">{t('markedUi.pokedex.exploreTitle')}</h2>
                        <span className="pokedex-header__count figure">
                            {t('markedUi.pokedex.speciesCount', { count: filteredTotal })}
                        </span>
                        {/* A little mascot (2026-11-11): curious while the trainer
                            searches, a loving nod for a new favourite. */}
                        <MascotCompanion listen rest={searchInput ? 'curioso' : 'feliz'} size="sm" stage={false} className="pokedex-mascot" />
                    </div>

                    {hasHeaderChips && (
                        <div className="pokedex-header__chips" aria-label={t('markedUi.pokedex.filters')}>
                            {[...selectedTypes].map((type) => (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() => handleTypeSelection(type)}
                                    className="pokedex-active-chip pokedex-active-chip--type"
                                    style={{ '--type-chip': typeColors[type] }}
                                    aria-label={`${t('common.clear')}: ${t(`types.${type}`, { defaultValue: type })}`}
                                >
                                    {typeIcons[type] && (
                                        <img src={typeIcons[type]} alt="" aria-hidden="true" className="pokedex-active-chip__icon" />
                                    )}
                                    <span>{t(`types.${type}`, { defaultValue: type })}</span>
                                    <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                                </button>
                            ))}

                            {selectedGeneration && selectedGeneration !== 'all' && (
                                <button
                                    type="button"
                                    onClick={() => setSelectedGeneration('all')}
                                    className="pokedex-active-chip"
                                    aria-label={`${t('common.clear')}: ${selectedGeneration}`}
                                >
                                    <span className="capitalize">{selectedGeneration.replace('-', ' ')}</span>
                                    <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                                </button>
                            )}

                            {selectedGameLabel && (
                                <button
                                    type="button"
                                    onClick={() => setSelectedGame('all')}
                                    className="pokedex-active-chip"
                                    aria-label={`${t('common.clear')}: ${selectedGameLabel}`}
                                >
                                    <span>{selectedGameLabel}</span>
                                    <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                                </button>
                            )}

                            {showOnlyFavorites && (
                                <button
                                    type="button"
                                    onClick={() => setShowOnlyFavorites(false)}
                                    className="pokedex-active-chip pokedex-active-chip--fav"
                                    aria-label={`${t('common.clear')}: ${t('pokedex.favoritesOnly')}`}
                                >
                                    <Star className="h-3 w-3 fill-current shrink-0" aria-hidden="true" />
                                    <span>{t('pokedex.favoritesOnly')}</span>
                                    <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    )}
                </div>

                <span className="pokedex-header__hint">{t('markedUi.pokedex.quickPeekHint')}</span>
            </header>

            <div className="mb-4">
                {dexTrackerBar}
            </div>

            <section className="pokedex-desktop-section">
                {isInitialLoading ? (
                    <div className="pokedex-desktop-loading">
                        <Loader scene="pokedex" />
                    </div>
                ) : (
                    <>
                        <div
                            className="pokedex-desktop-grid"
                            style={{ '--pokedex-cols': desktopCols }}
                        >
                            <PokedexGrid
                                pokemons={gridPokemons}
                                favoritePokemons={favoritePokemons}
                                dexData={dexData}
                                dexGameKey={dexGameKey}
                                onOpen={handleOpenCard}
                                onToggleFavorite={handleToggleFavorite}
                                onCycleDexStatus={handleCycleDexStatus}
                                lastRef={dexFilter === 'all' ? lastPokemonElementRef : null}
                                t={t}
                            />
                        </div>

                        {isFetchingMore && (
                            <div className="pokedex-desktop-more">
                                <Loader size="sm" />
                            </div>
                        )}

                        {gridPokemons.length === 0 && !isInitialLoading && (
                            <div className="pokedex-desktop-empty">
                                {emptyState}
                            </div>
                        )}
                    </>
                )}
            </section>

            <PokedexFloatDock
                searchInput={searchInput}
                setSearchInput={setSearchInput}
                selectedTypes={selectedTypes}
                handleTypeSelection={handleTypeSelection}
                typeMatchMode={typeMatchMode}
                setTypeMatchMode={setTypeMatchMode}
                selectedGeneration={selectedGeneration}
                setSelectedGeneration={setSelectedGeneration}
                generations={generations}
                games={games}
                selectedGame={selectedGame}
                onOpenGamePicker={() => setIsGamePickerOpen(true)}
                showOnlyFavorites={showOnlyFavorites}
                setShowOnlyFavorites={setShowOnlyFavorites}
                activeFilterCount={activeFilterCount}
                onClearFilters={clearFilters}
                cols={desktopCols}
                onCycleCols={cycleDesktopCols}
            />

            {spotlightPokemon && (
                <PokedexSpotlightModal
                    pokemon={spotlightPokemon}
                    list={spotlightList}
                    onSelectPokemon={stepSpotlight}
                    onClose={closeSpotlight}
                    isFavorite={favoritePokemons.has(spotlightPokemon.id)}
                    onToggleFavorite={handleToggleFavorite}
                    fromPath={currentFromPath}
                />
            )}

            <GamePickerModal
                isOpen={isGamePickerOpen}
                onClose={() => setIsGamePickerOpen(false)}
                games={games}
                selectedGame={selectedGame}
                onSelectGame={setSelectedGame}
            />
        </main>
    );
}
