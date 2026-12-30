import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom';
import { loadPokemonIndex } from '../services/pokemonDataCache';
import { PEEK_PARAM, findPeek } from '../utils/pokedexPeek';
import { useReplaceSearchParams } from './useUrlParam';

// Holding an arrow key steps ~30 times a second, and Safari throws past 100
// history writes in a short window: the card moves at once, its address at
// most this often.
const STEP_WRITE_MS = 250;

/**
 * The desktop Pokédex's quick-peek card as an address (utils/pokedexPeek.js).
 *
 * Opening pushes an entry, so the browser's Back closes the card and only the
 * card. Stepping to a neighbour replaces it: Back never walks the list in
 * reverse. Closing steps back over the entry this visit pushed; a card that
 * came from a link has nothing behind it, so its address is cleaned in place.
 *
 * A phone has no card: the same address opens the Pokémon's page there.
 */
export function usePokedexPeek({ isMobile }) {
    const [params] = useSearchParams();
    const location = useLocation();
    const action = useNavigationType();
    const navigate = useNavigate();
    const write = useReplaceSearchParams();
    const key = params.get(PEEK_PARAM) || '';

    // The entry just clicked or stepped to: shown without waiting for the
    // address. Null when the address came first (a link, Back, Forward).
    const [picked, setPicked] = useState(null);
    const [index, setIndex] = useState(null);
    const lastWrite = useRef(0);
    const timer = useRef(0);
    const closing = useRef(false);
    const wasOpen = useRef(false);

    useLayoutEffect(() => {
        closing.current = false;
        if (key && action !== 'POP') return;
        window.clearTimeout(timer.current);
        setPicked(null);
    }, [location.key, key, action]);
    useEffect(() => () => window.clearTimeout(timer.current), []);

    const clean = useCallback(() => { write((next) => next.delete(PEEK_PARAM)); }, [write]);

    // An address nobody clicked here: look it up in the whole index, not in the
    // list (the link may carry filters that leave this Pokémon out).
    const lookUp = Boolean(key) && !picked && !index;
    useEffect(() => {
        if (!lookUp) return undefined;
        let cancelled = false;
        // A failed load is the list's own LoadError; the address waits with it.
        loadPokemonIndex().then((list) => { if (!cancelled) setIndex(list); }).catch(() => {});
        return () => { cancelled = true; };
    }, [lookUp]);
    const found = picked || findPeek(index, key);
    const unknown = Boolean(key && index && !found);
    useEffect(() => { if (unknown) clean(); }, [unknown, clean]);

    const open = useCallback((pokemon) => {
        const next = new URLSearchParams(window.location.search);
        // A double click opens one card, not two entries.
        const already = next.has(PEEK_PARAM);
        next.set(PEEK_PARAM, pokemon.name);
        const usr = window.history.state?.usr;
        setPicked(pokemon);
        navigate({ search: `?${next}` }, { replace: already, state: already ? usr : { ...usr, peek: true } });
    }, [navigate]);

    const step = useCallback((pokemon) => {
        setPicked(pokemon);
        const save = () => {
            lastWrite.current = Date.now();
            write((next) => next.set(PEEK_PARAM, pokemon.name));
        };
        window.clearTimeout(timer.current);
        const wait = STEP_WRITE_MS - (Date.now() - lastWrite.current);
        if (wait <= 0) save();
        else timer.current = window.setTimeout(save, wait);
    }, [write]);

    const close = useCallback(() => {
        if (closing.current || !new URLSearchParams(window.location.search).has(PEEK_PARAM)) return;
        closing.current = true;
        window.clearTimeout(timer.current);
        if (window.history.state?.usr?.peek) navigate(-1);
        else clean();
    }, [navigate, clean]);

    // A window narrowed over an open card closes it; an address that arrives on
    // a phone is the Pokémon's own page.
    useEffect(() => {
        if (!key) wasOpen.current = false;
        else if (!isMobile) wasOpen.current = true;
        else if (wasOpen.current) close();
        else navigate(`/pokemon/${encodeURIComponent(key)}`, { replace: true, state: { from: '/pokedex' } });
    }, [key, isMobile, close, navigate]);

    return { pokemon: key && !isMobile ? found : null, open, step, close };
}
