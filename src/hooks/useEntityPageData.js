import { useCallback, useEffect, useState } from 'react';

// fetchJsonCached names the HTTP status in its message.
const isNotFound = (error) => /\b404\b/.test(error?.message || '');

/**
 * Loads the record behind a detail page (/abilities/:name, /moves/:name).
 * status: 'loading' | 'ready' | 'missing' | 'failed' — 'missing' is an address
 * that names nothing, 'failed' a request that did not make it. The second can
 * be tried again (`retry`); telling someone offline that Thunderbolt does not
 * exist could not.
 */
export function useEntityPageData(name, load) {
    const [state, setState] = useState({ status: 'loading', data: null });
    const [attempt, setAttempt] = useState(0);
    const retry = useCallback(() => setAttempt((n) => n + 1), []);

    useEffect(() => {
        let cancelled = false;
        setState({ status: 'loading', data: null });
        Promise.resolve(load(name))
            .then((data) => {
                if (!cancelled) setState(data ? { status: 'ready', data } : { status: 'missing', data: null });
            })
            .catch((error) => {
                if (!cancelled) setState({ status: isNotFound(error) ? 'missing' : 'failed', data: null });
            });
        return () => { cancelled = true; };
    }, [name, load, attempt]);

    return { ...state, retry };
}
