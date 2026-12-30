import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';

import { useTranslation } from '../hooks/useTranslation';
import { useIslandStore } from '../store/useIslandStore';
import { glyphMotion } from '../utils/glyphMotion';
import { navHue } from '../utils/navHue';
import { MascotFace } from './Mascot';

/**
 * One tab of the phone's dock. A destination is a link (a long press opens it
 * in a new tab); Mais opens a sheet, so it is a button.
 *
 * Only the current tab shows its label (2026-11-09, the references'
 * label-on-active dock): every tab is named by its full label, shown or not —
 * after the short one on screen, so a voice command can say what it reads.
 *
 * The Jogos tab also takes the island in while the island would cover a
 * page's primary button (`LiveIsland`): his face for the glyph, the day's
 * figure after the word.
 */
export function DockTab({ tab, onNavigate }) {
    const { t } = useTranslation();
    const isGames = tab.key === 'games';
    const day = useIslandStore((s) => (isGames ? s.docked : null));
    useEffect(() => {
        if (!isGames) return undefined;
        const { setHasTab } = useIslandStore.getState();
        setHasTab(true);
        return () => setHasTab(false);
    }, [isGames]);

    const Tab = tab.action ? 'button' : Link;
    const tabProps = tab.action
        ? { type: 'button', onClick: tab.action, 'aria-haspopup': 'dialog' }
        : { to: tab.path, onClick: (event) => onNavigate(tab.path, event), 'aria-current': tab.active ? 'page' : undefined };
    const name = tab.shortLabel ? `${tab.shortLabel} · ${tab.label}` : tab.label;
    return (
        <Tab
            {...tabProps}
            className={`app-shell__tab ${tab.active ? 'is-active' : ''} ${day ? 'has-island' : ''}`}
            aria-label={day ? `${name} ${day.played}/${day.total} · ${t('nav.gamesDone', { n: day.played, total: day.total })}` : name}
        >
            <span className="app-shell__tab-icon" aria-hidden="true" data-glyph={glyphMotion(tab.key)} style={{ '--nav-hue': navHue(tab.key) }}>
                {day ? <MascotFace mood={day.mood} size="xs" className="app-shell__tab-face" /> : tab.icon}
            </span>
            <span className="app-shell__tab-label">
                {tab.shortLabel || tab.label}
                {day && <>{' '}<span className="app-shell__tab-figure">{day.played}/{day.total}</span></>}
            </span>
        </Tab>
    );
}

export default DockTab;
