import React from 'react';
import '../styles/bst-term.css';
import { AnchoredPopover } from './AnchoredPopover';
import { useTranslation } from '../hooks/useTranslation';

/**
 * "BST" as a word that explains itself (2026-12-30: a user could not find what
 * it meant anywhere). A tap, not a hover — half the visits are on a phone.
 * `label` is what the place already calls it.
 */
export function BstTerm({ label, note = '' }) {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = React.useState(false);
    const anchorRef = React.useRef(null);
    const popoverRef = React.useRef(null);

    React.useEffect(() => {
        if (!isOpen) return undefined;
        const onDown = (event) => {
            if (anchorRef.current?.contains(event.target) || popoverRef.current?.contains(event.target)) return;
            setIsOpen(false);
        };
        const onKey = (event) => {
            if (event.key === 'Escape') { setIsOpen(false); anchorRef.current?.focus(); }
        };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [isOpen]);

    return (
        <>
            <button
                ref={anchorRef}
                type="button"
                className="bst-term touch-target"
                onClick={() => setIsOpen((open) => !open)}
                aria-expanded={isOpen}
                aria-label={t('bst.aria', { label })}
            >
                {label}
            </button>
            <AnchoredPopover isOpen={isOpen} anchorRef={anchorRef} popoverRef={popoverRef} ariaLabel={t('bst.title')} offset={6} className="menu-surface bst-term__card">
                <p className="bst-term__title">{t('bst.title')}</p>
                <p>{t('bst.body')}{note && ` ${note}`}</p>
                <p className="bst-term__scale">{t('bst.scale')}</p>
            </AnchoredPopover>
        </>
    );
}
