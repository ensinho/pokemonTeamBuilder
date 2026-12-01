import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ClipboardPaste, Upload } from 'lucide-react';
import { useModalA11y } from '../../hooks/useModalA11y';
import { useTranslation } from '../../hooks/useTranslation';
import { loadPokemonIndex } from '../../services/pokemonDataCache';
import { parseShowdownPaste } from '../../utils/showdownImport';
import { getPokemonFrontSpriteUrl } from '../../utils/pokemonSprites';
import { typeColors } from '../../constants/types';
import { CloseIcon, ShowdownIcon } from '../icons';
import { Loader } from '../Loader';
import { Sprite } from '../Sprite';
import '../../styles/showdown-import.css';

export function ShowdownImportModal({ onClose, onImport }) {
    const { t } = useTranslation();
    const dialogRef = useModalA11y(onClose);

    const [paste, setPaste] = useState('');
    const [teamName, setTeamName] = useState('');
    const [pokemonIndex, setPokemonIndex] = useState([]);
    const [isImporting, setIsImporting] = useState(false);

    useEffect(() => {
        let alive = true;
        loadPokemonIndex()
            .then((list) => { if (alive) setPokemonIndex(list || []); })
            .catch(() => { /* fallback handled by empty index */ });
        return () => { alive = false; };
    }, []);

    const parsed = useMemo(() => parseShowdownPaste(paste, pokemonIndex), [paste, pokemonIndex]);

    const handlePasteClipboard = async () => {
        try {
            const text = await navigator.clipboard?.readText?.();
            if (text) setPaste(text);
        } catch (_) {
            /* clipboard read blocked — user can paste into textarea manually */
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (parsed.sets.length === 0 || isImporting) return;
        setIsImporting(true);
        try {
            const finalName = teamName.trim() || parsed.teamName || t('showdownImport.defaultTeamName');
            const ok = await onImport({
                name: finalName,
                pokemons: parsed.sets,
            });
            if (ok) onClose();
        } finally {
            setIsImporting(false);
        }
    };

    return (
        <div className="modal-scrim" onClick={onClose} role="presentation">
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="showdown-import-title"
                tabIndex={-1}
                className="modal-panel modal-panel--lg"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="modal-header">
                    <div className="sd-import__heading">
                        <span className="sd-import__icon" aria-hidden="true">
                            <ShowdownIcon className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                            <h2 id="showdown-import-title" className="modal-title">{t('showdownImport.title')}</h2>
                            <p className="modal-subtitle">{t('showdownImport.subtitle')}</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} aria-label={t('common.close')} className="modal-close">
                        <CloseIcon />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="sd-import__form">
                    <div className="modal-body custom-scrollbar sd-import__body">
                        <div className="field">
                            <div className="sd-import__label-row">
                                <label htmlFor="sd-import-paste" className="field-label">{t('showdownImport.pasteLabel')}</label>
                                {typeof navigator !== 'undefined' && navigator.clipboard?.readText && (
                                    <button
                                        type="button"
                                        onClick={handlePasteClipboard}
                                        className="btn btn-ghost btn-sm"
                                    >
                                        <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                                        {t('showdownImport.pasteClipboard')}
                                    </button>
                                )}
                            </div>
                            <textarea
                                id="sd-import-paste"
                                value={paste}
                                onChange={(e) => setPaste(e.target.value)}
                                placeholder={t('showdownImport.placeholder')}
                                rows={8}
                                spellCheck={false}
                                className="textarea-clean sd-import__textarea"
                            />
                        </div>

                        <div className="field">
                            <label htmlFor="sd-import-name" className="field-label">{t('showdownImport.teamNameLabel')}</label>
                            <input
                                id="sd-import-name"
                                type="text"
                                value={teamName}
                                onChange={(e) => setTeamName(e.target.value)}
                                placeholder={parsed.teamName || t('showdownImport.teamNamePlaceholder')}
                                maxLength={48}
                                className="input-clean"
                            />
                        </div>

                        {parsed.sets.length > 0 && (
                            <div className="sd-import__preview">
                                <div className="sd-import__preview-head">
                                    <span className="sd-import__preview-title">{t('showdownImport.previewTitle')}</span>
                                    <span className="count-badge">{parsed.sets.length}/6</span>
                                </div>
                                <ul className="sd-import__list">
                                    {parsed.sets.map((set, index) => {
                                        const spriteId = set.entry?.id || set.id;
                                        const firstType = set.entry?.types?.[0];
                                        return (
                                            <li
                                                key={`${set.name}-${index}`}
                                                className="sd-import__item"
                                                style={{ '--card-type': (firstType && typeColors[firstType]) || 'var(--color-primary)' }}
                                            >
                                                <span className="sd-import__sprite type-platform">
                                                    <Sprite
                                                        src={getPokemonFrontSpriteUrl(spriteId, { shiny: set.isShiny })}
                                                        alt={set.name}
                                                        className="h-11 w-11"
                                                    />
                                                </span>
                                                <div className="sd-import__meta min-w-0">
                                                    <span className="sd-import__name truncate">
                                                        {set.name}
                                                        {set.isShiny ? ' ★' : ''}
                                                    </span>
                                                    <span className="sd-import__sub truncate">
                                                        {[
                                                            set.item || null,
                                                            set.nature ? `${set.nature.charAt(0).toUpperCase()}${set.nature.slice(1)}` : null,
                                                            set.moves.length > 0 ? t('showdownImport.movesCount', { n: set.moves.length }) : null,
                                                        ].filter(Boolean).join(' · ') || t('showdownImport.readyToLoad')}
                                                    </span>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}

                        {parsed.unresolved.length > 0 && (
                            <div className="sd-import__warn" role="status">
                                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>{t('showdownImport.unresolvedWarning', { names: parsed.unresolved.join(', ') })}</span>
                            </div>
                        )}
                    </div>

                    <div className="modal-footer modal-footer--ruled">
                        <button type="button" onClick={onClose} className="btn btn-ghost">
                            {t('common.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={parsed.sets.length === 0 || isImporting}
                            className="btn btn-primary"
                            aria-busy={isImporting || undefined}
                        >
                            {isImporting
                                ? <Loader size="xs" className="loader--inherit" />
                                : <Upload className="h-4 w-4" aria-hidden="true" />}
                            {t('showdownImport.importBtn', { n: parsed.sets.length })}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default ShowdownImportModal;
