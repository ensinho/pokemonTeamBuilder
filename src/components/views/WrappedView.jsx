import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Loader } from '../Loader';
import { WrappedStory } from '../wrapped/WrappedStory';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { useWrapped } from '../../hooks/useWrapped';
import { wrappedSeason, wrappedSeenKey } from '../../utils/wrapped';
import { writeLocal } from '../../utils/safeStorage';
import '../../styles/wrapped.css';

// The figures the story starts with, if the slow reads (the puzzles'
// listener, the Pokédex index) have not answered by then.
const START_ANYWAY_MS = 2500;

/**
 * `/wrapped` — PokemonBuilder Wrapped (utils/wrapped.js, docs/modules/wrapped.md).
 * The year is taken as a snapshot when the story starts, so a figure never
 * changes under a slide that is showing it. Closing goes back to where the
 * trainer came from (Home, when the story was the first page).
 */
export function WrappedView() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [{ year }] = useState(() => wrappedSeason());
    const { wrapped, ready } = useWrapped(year);
    const [story, setStory] = useState(null);
    const [waited, setWaited] = useState(false);
    useDocumentMeta({ title: t('wrapped.pageTitle', { year }) });

    useEffect(() => {
        const id = setTimeout(() => setWaited(true), START_ANYWAY_MS);
        return () => clearTimeout(id);
    }, []);
    useEffect(() => {
        if (!story && (ready || waited)) setStory(wrapped);
    }, [story, ready, waited, wrapped]);

    const close = useCallback(() => {
        if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
        else navigate('/', { replace: true });
    }, [navigate]);
    const finished = useCallback(() => { writeLocal(wrappedSeenKey(year), '1'); }, [year]);

    if (!story) {
        return (
            <div className="wrapped wrapped--waiting" role="status">
                <Loader size="lg" scene="think" label={t('wrapped.preparing')} />
            </div>
        );
    }
    return <WrappedStory wrapped={story} onClose={close} onFinished={finished} />;
}

export default WrappedView;
