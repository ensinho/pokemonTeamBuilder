import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowLeftRight,
    ArrowUpDown,
    Eraser,
    ExternalLink,
    Palette,
    Plus,
    Search,
    Sparkles,
    Swords,
    Trash2,
    X,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { useAuthStore } from '../../store/useAuthStore';
import { usePcBoxesStore } from '../../store/usePcBoxesStore';
import { loadPokemonIndex } from '../../services/pokemonDataCache';
import { confirmAction } from '../../store/useConfirmStore';
import { toast } from '../../store/useToastStore';
import { useShinyBurst } from '../../hooks/useShinyBurst';
import { typeColors, typeIcons } from '../../constants/types';
import { getPokemonFrontSpriteUrl } from '../../utils/pokemonSprites';
import { monLabel, searchMons } from '../../utils/tierList';
import {
    BOX_SLOTS,
    BOX_WALLPAPERS,
    MAX_BOXES,
    MAX_BOX_NAME,
    MAX_NOTE_LENGTH,
    addBox,
    addPokemonToBox,
    clearBox,
    countBoxSlots,
    deleteBox,
    moveOrSwapSlot,
    renameBox,
    selectBox,
    setBoxSlot,
    setBoxWallpaper,
    sortBox,
    transferToBox,
} from '../../utils/pcBoxes';
import { BottomSheet } from '../BottomSheet';
import { Sprite } from '../Sprite';
import { Loader } from '../Loader';
import '../../styles/pc-boxes-view.css';

export function PcBoxesView({ onAddToTeam }) {
    const { t } = useTranslation();
    const userId = useAuthStore((s) => s.userId);
    const store = usePcBoxesStore((s) => s.data);
    const hydrateForUser = usePcBoxesStore((s) => s.hydrateForUser);
    const updateBoxes = usePcBoxesStore((s) => s.updateBoxes);
    const shinyBurst = useShinyBurst();

    const [mons, setMons] = useState(null);
    const [selectedSlot, setSelectedSlot] = useState(null); // number | null
    const [movingFrom, setMovingFrom] = useState(null); // { boxId, slotIndex } | null
    const [pickerSlot, setPickerSlot] = useState(null); // number | 'next' | null
    const [pickerQuery, setPickerQuery] = useState('');
    const [wallpaperOpen, setWallpaperOpen] = useState(false);
    const [dragSource, setDragSource] = useState(null);

    useEffect(() => {
        if (userId) hydrateForUser(userId);
    }, [userId, hydrateForUser]);

    useEffect(() => {
        let alive = true;
        loadPokemonIndex()
            .then((list) => { if (alive) setMons(list || []); })
            .catch(() => { if (alive) setMons([]); });
        return () => { alive = false; };
    }, []);

    const monsById = useMemo(
        () => new Map((mons || []).map((m) => [m.id, { ...m, label: monLabel(m.name) }])),
        [mons],
    );

    const activeBox = useMemo(
        () => store.boxes.find((b) => b.id === store.currentId) || store.boxes[0],
        [store],
    );

    const activeBoxCount = countBoxSlots(activeBox);
    const boxTone = typeColors[activeBox?.wallpaper] || 'var(--color-primary)';

    const inspectedEntry = selectedSlot !== null ? activeBox?.slots?.[selectedSlot] || null : null;
    const inspectedMon = inspectedEntry ? monsById.get(inspectedEntry.id) || null : null;

    const pickerResults = useMemo(() => {
        if (!mons) return [];
        return pickerQuery.trim() ? searchMons(mons, pickerQuery, 48) : mons.slice(0, 48);
    }, [mons, pickerQuery]);

    const handleSelectBox = (boxId) => {
        updateBoxes((prev) => selectBox(prev, boxId), userId);
        setSelectedSlot(null);
        setWallpaperOpen(false);
    };

    const handleAddBox = () => {
        if (store.boxes.length >= MAX_BOXES) return;
        updateBoxes((prev) => addBox(prev, { name: t('pcBoxes.defaultBoxName', { n: prev.boxes.length + 1 }) }), userId);
        setSelectedSlot(null);
    };

    const handleRenameBox = (value) => {
        updateBoxes((prev) => renameBox(prev, activeBox.id, value), userId);
    };

    const handleDeleteBox = async () => {
        if (store.boxes.length <= 1) return;
        const ok = await confirmAction({
            title: t('pcBoxes.deleteBoxTitle', { name: activeBox.name }),
            message: t('pcBoxes.deleteBoxMessage'),
            confirmText: t('common.delete'),
        });
        if (!ok) return;
        updateBoxes((prev) => deleteBox(prev, activeBox.id), userId);
        setSelectedSlot(null);
        setMovingFrom(null);
    };

    const handleClearBox = () => {
        if (activeBoxCount === 0) return;
        const snapshot = store;
        updateBoxes((prev) => clearBox(prev, activeBox.id), userId);
        setSelectedSlot(null);
        setMovingFrom(null);
        toast.info(t('pcBoxes.boxCleared', { name: activeBox.name }), {
            actions: [{
                label: t('toast.undo'),
                onClick: () => updateBoxes(snapshot, userId),
            }],
        });
    };

    const handleSortBox = (mode) => {
        updateBoxes((prev) => sortBox(prev, activeBox.id, mode, monsById), userId);
        setSelectedSlot(null);
        setMovingFrom(null);
    };

    const handleSlotClick = (slotIndex) => {
        const slotEntry = activeBox.slots[slotIndex];

        // If a Pokémon is currently lifted to move/swap, drop it here.
        if (movingFrom) {
            if (movingFrom.boxId === activeBox.id && movingFrom.slotIndex === slotIndex) {
                setMovingFrom(null);
                return;
            }
            updateBoxes(
                (prev) => moveOrSwapSlot(prev, movingFrom.boxId, movingFrom.slotIndex, activeBox.id, slotIndex),
                userId,
            );
            setMovingFrom(null);
            setSelectedSlot(slotIndex);
            return;
        }

        if (!slotEntry) {
            setPickerSlot(slotIndex);
            setPickerQuery('');
            return;
        }

        setSelectedSlot(selectedSlot === slotIndex ? null : slotIndex);
    };

    const handlePickPokemon = (mon) => {
        if (!mon) return;
        if (pickerSlot === 'next') {
            let placed = -1;
            updateBoxes((prev) => {
                const res = addPokemonToBox(prev, activeBox.id, { id: mon.id });
                placed = res.slotIndex;
                return res.store;
            }, userId);
            if (placed === -1) {
                toast.warning(t('pcBoxes.boxFull'));
            } else {
                setSelectedSlot(placed);
            }
        } else if (Number.isInteger(pickerSlot)) {
            updateBoxes((prev) => setBoxSlot(prev, activeBox.id, pickerSlot, { id: mon.id }), userId);
            setSelectedSlot(pickerSlot);
        }
        setPickerSlot(null);
        setPickerQuery('');
    };

    const handleToggleShiny = () => {
        if (selectedSlot === null || !inspectedEntry) return;
        if (!inspectedEntry.shiny) shinyBurst.fire();
        updateBoxes(
            (prev) => setBoxSlot(prev, activeBox.id, selectedSlot, { ...inspectedEntry, shiny: !inspectedEntry.shiny }),
            userId,
        );
    };

    const handleNoteChange = (note) => {
        if (selectedSlot === null || !inspectedEntry) return;
        updateBoxes(
            (prev) => setBoxSlot(prev, activeBox.id, selectedSlot, { ...inspectedEntry, note }),
            userId,
        );
    };

    const handleRemoveSlot = () => {
        if (selectedSlot === null || !inspectedEntry) return;
        const snapshot = store;
        const removedName = inspectedMon?.label || `#${inspectedEntry.id}`;
        updateBoxes((prev) => setBoxSlot(prev, activeBox.id, selectedSlot, null), userId);
        setSelectedSlot(null);
        toast.info(t('pcBoxes.removedToast', { name: removedName }), {
            actions: [{
                label: t('toast.undo'),
                onClick: () => updateBoxes(snapshot, userId),
            }],
        });
    };

    const handleTransferToBox = (targetBoxId) => {
        if (selectedSlot === null || !inspectedEntry || targetBoxId === activeBox.id) return;
        let movedIndex = -1;
        updateBoxes((prev) => {
            const res = transferToBox(prev, activeBox.id, selectedSlot, targetBoxId);
            movedIndex = res.targetIndex;
            return res.store;
        }, userId);
        if (movedIndex === -1) {
            toast.warning(t('pcBoxes.targetBoxFull'));
        } else {
            setSelectedSlot(null);
            const target = store.boxes.find((b) => b.id === targetBoxId);
            toast.success(t('pcBoxes.transferredToast', { box: target?.name || '' }));
        }
    };

    if (!mons) {
        return (
            <div className="flex items-center justify-center py-16">
                <Loader scene="pokedex" />
            </div>
        );
    }

    return (
        <section className="pc-boxes-view" aria-label={t('pcBoxes.title')}>
            {/* Box switcher strip */}
            <div className="pc-boxes-rail" role="tablist" aria-label={t('pcBoxes.boxListAria')}>
                {store.boxes.map((box) => {
                    const active = box.id === activeBox.id;
                    const count = countBoxSlots(box);
                    return (
                        <button
                            key={box.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => handleSelectBox(box.id)}
                            className={`pc-boxes-pill ${active ? 'is-active' : ''}`}
                            style={{ '--box-tone': typeColors[box.wallpaper] || 'var(--color-primary)' }}
                        >
                            <span className="pc-boxes-pill__dot" aria-hidden="true" />
                            <span className="pc-boxes-pill__name truncate">{box.name}</span>
                            <span className="pc-boxes-pill__count">{count}</span>
                        </button>
                    );
                })}
                {store.boxes.length < MAX_BOXES && (
                    <button
                        type="button"
                        onClick={handleAddBox}
                        className="pc-boxes-pill pc-boxes-pill--add"
                        title={t('pcBoxes.addBox')}
                    >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('pcBoxes.addBox')}</span>
                    </button>
                )}
            </div>

            {/* Main PC Box panel */}
            <div className="pc-box-stage" style={{ '--box-tone': boxTone }}>
                <header className="pc-box-stage__header">
                    <div className="pc-box-stage__title-group">
                        <input
                            type="text"
                            value={activeBox.name}
                            onChange={(e) => handleRenameBox(e.target.value)}
                            maxLength={MAX_BOX_NAME}
                            aria-label={t('pcBoxes.boxNameAria')}
                            className="pc-box-stage__name-input"
                        />
                        <span className="count-badge">{activeBoxCount}/{BOX_SLOTS}</span>
                    </div>

                    <div className="pc-box-stage__actions">
                        <button
                            type="button"
                            onClick={() => { setPickerSlot('next'); setPickerQuery(''); }}
                            disabled={activeBoxCount >= BOX_SLOTS}
                            className="btn btn-primary btn-sm"
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            {t('pcBoxes.addPokemon')}
                        </button>
                        <button
                            type="button"
                            onClick={() => setWallpaperOpen((v) => !v)}
                            aria-expanded={wallpaperOpen}
                            className={`btn btn-secondary btn-sm ${wallpaperOpen ? 'is-active' : ''}`}
                            title={t('pcBoxes.wallpaper')}
                        >
                            <Palette className="h-4 w-4" aria-hidden="true" />
                            <span className="hidden sm:inline">{t('pcBoxes.wallpaper')}</span>
                        </button>
                        <div className="pc-box-stage__sort">
                            <ArrowUpDown className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                            <select
                                aria-label={t('pcBoxes.sortAria')}
                                defaultValue=""
                                onChange={(e) => {
                                    if (e.target.value) handleSortBox(e.target.value);
                                    e.target.value = '';
                                }}
                                className="pc-box-stage__sort-select"
                            >
                                <option value="" disabled>{t('pcBoxes.sortLabel')}</option>
                                <option value="dex">{t('pcBoxes.sortDex')}</option>
                                <option value="name">{t('pcBoxes.sortName')}</option>
                                <option value="type">{t('pcBoxes.sortType')}</option>
                            </select>
                        </div>
                        <button
                            type="button"
                            onClick={handleClearBox}
                            disabled={activeBoxCount === 0}
                            className="btn btn-ghost btn-icon btn-sm"
                            aria-label={t('pcBoxes.clearBox')}
                            title={t('pcBoxes.clearBox')}
                        >
                            <Eraser className="h-4 w-4" aria-hidden="true" />
                        </button>
                        {store.boxes.length > 1 && (
                            <button
                                type="button"
                                onClick={handleDeleteBox}
                                className="btn btn-ghost btn-icon btn-sm text-danger"
                                aria-label={t('pcBoxes.deleteBox')}
                                title={t('pcBoxes.deleteBox')}
                            >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                        )}
                    </div>
                </header>

                {wallpaperOpen && (
                    <div className="pc-box-wallpapers" role="group" aria-label={t('pcBoxes.wallpaper')}>
                        {BOX_WALLPAPERS.map((type) => (
                            <button
                                key={type}
                                type="button"
                                onClick={() => updateBoxes((prev) => setBoxWallpaper(prev, activeBox.id, type), userId)}
                                className={`pc-box-wallpapers__swatch ${activeBox.wallpaper === type ? 'is-selected' : ''}`}
                                style={{ '--swatch-tone': typeColors[type] }}
                                aria-label={type}
                                aria-pressed={activeBox.wallpaper === type}
                                title={type}
                            >
                                <img src={typeIcons[type]} alt="" className="h-4 w-4 object-contain" />
                            </button>
                        ))}
                    </div>
                )}

                {movingFrom && (
                    <div className="pc-box-move-banner" role="status">
                        <ArrowLeftRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{t('pcBoxes.movingHint')}</span>
                        <button type="button" onClick={() => setMovingFrom(null)} className="btn btn-ghost btn-sm ml-auto">
                            {t('common.cancel')}
                        </button>
                    </div>
                )}

                {/* Classic 6 × 5 PC Box grid */}
                <div className="pc-box-grid" role="grid" aria-label={activeBox.name}>
                    {activeBox.slots.map((entry, idx) => {
                        const mon = entry ? monsById.get(entry.id) : null;
                        const isSelected = selectedSlot === idx;
                        const isLifted = movingFrom?.boxId === activeBox.id && movingFrom?.slotIndex === idx;
                        return (
                            <button
                                key={idx}
                                type="button"
                                draggable={Boolean(entry)}
                                onDragStart={() => { if (entry) setDragSource({ boxId: activeBox.id, slotIndex: idx }); }}
                                onDragOver={(e) => { if (dragSource) e.preventDefault(); }}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    if (!dragSource) return;
                                    updateBoxes(
                                        (prev) => moveOrSwapSlot(prev, dragSource.boxId, dragSource.slotIndex, activeBox.id, idx),
                                        userId,
                                    );
                                    setDragSource(null);
                                    setSelectedSlot(idx);
                                }}
                                onDragEnd={() => setDragSource(null)}
                                onClick={() => handleSlotClick(idx)}
                                className={`pc-box-slot ${entry ? 'is-filled' : 'is-empty'} ${isSelected ? 'is-selected' : ''} ${isLifted ? 'is-lifted' : ''}`}
                                aria-label={entry
                                    ? t('pcBoxes.slotFilledAria', { name: mon?.label || `#${entry.id}`, slot: idx + 1 })
                                    : t('pcBoxes.slotEmptyAria', { slot: idx + 1 })}
                                title={entry ? `${mon?.label || `#${entry.id}`}${entry.note ? ` · ${entry.note}` : ''}` : t('pcBoxes.slotEmptyTitle')}
                            >
                                {entry ? (
                                    <>
                                        <Sprite
                                            src={getPokemonFrontSpriteUrl(entry.id, { shiny: Boolean(entry.shiny) })}
                                            alt=""
                                            className="pc-box-slot__sprite"
                                        />
                                        {entry.shiny && (
                                            <span className="pc-box-slot__shiny" aria-hidden="true">★</span>
                                        )}
                                        {entry.note && (
                                            <span className="pc-box-slot__note-dot" aria-hidden="true" />
                                        )}
                                    </>
                                ) : (
                                    <Plus className="pc-box-slot__plus h-3.5 w-3.5" aria-hidden="true" />
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Selected Slot Inspector */}
                {inspectedEntry && (
                    <div className="pc-box-inspector">
                        <div className="pc-box-inspector__identity">
                            <span
                                className="pc-box-inspector__art type-platform"
                                style={{ '--card-type': (inspectedMon?.types?.[0] && typeColors[inspectedMon.types[0]]) || 'var(--color-primary)' }}
                            >
                                <Sprite
                                    src={getPokemonFrontSpriteUrl(inspectedEntry.id, { shiny: Boolean(inspectedEntry.shiny) })}
                                    alt={inspectedMon?.label || `#${inspectedEntry.id}`}
                                    className="h-14 w-14"
                                />
                            </span>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                    <h3 className="pc-box-inspector__name truncate">
                                        {inspectedMon?.label || `#${inspectedEntry.id}`}
                                    </h3>
                                    <span className="font-mono text-xs text-muted">#{inspectedMon?.baseId || inspectedEntry.id}</span>
                                </div>
                                <div className="mt-1 flex items-center gap-1.5">
                                    {(inspectedMon?.types || []).map((type) => (
                                        <img key={type} src={typeIcons[type]} alt={type} className="h-4 w-4 object-contain" />
                                    ))}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedSlot(null)}
                                className="btn btn-ghost btn-icon btn-sm"
                                aria-label={t('common.close')}
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <div className="pc-box-inspector__note">
                            <input
                                type="text"
                                value={inspectedEntry.note || ''}
                                onChange={(e) => handleNoteChange(e.target.value)}
                                maxLength={MAX_NOTE_LENGTH}
                                placeholder={t('pcBoxes.notePlaceholder')}
                                aria-label={t('pcBoxes.noteLabel')}
                                className="input-clean"
                            />
                        </div>

                        <div className="pc-box-inspector__actions">
                            <button
                                type="button"
                                onClick={handleToggleShiny}
                                className={`btn btn-secondary btn-sm relative ${inspectedEntry.shiny ? 'is-shiny-on' : ''} ${shinyBurst.isBursting ? 'is-bursting' : ''}`}
                                aria-pressed={Boolean(inspectedEntry.shiny)}
                            >
                                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                                {t('pcBoxes.shinyBtn')}
                                {shinyBurst.burst}
                            </button>

                            <button
                                type="button"
                                onClick={() => setMovingFrom({ boxId: activeBox.id, slotIndex: selectedSlot })}
                                className="btn btn-secondary btn-sm"
                            >
                                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                                {t('pcBoxes.moveSlot')}
                            </button>

                            {store.boxes.length > 1 && (
                                <select
                                    aria-label={t('pcBoxes.moveToBox')}
                                    defaultValue=""
                                    onChange={(e) => {
                                        if (e.target.value) handleTransferToBox(e.target.value);
                                        e.target.value = '';
                                    }}
                                    className="select-clean pc-box-inspector__select"
                                >
                                    <option value="" disabled>{t('pcBoxes.moveToBox')}</option>
                                    {store.boxes
                                        .filter((b) => b.id !== activeBox.id)
                                        .map((b) => (
                                            <option key={b.id} value={b.id}>
                                                {b.name} ({countBoxSlots(b)}/{BOX_SLOTS})
                                            </option>
                                        ))}
                                </select>
                            )}

                            {onAddToTeam && inspectedMon && (
                                <button
                                    type="button"
                                    onClick={() => onAddToTeam(inspectedMon)}
                                    className="btn btn-secondary btn-sm"
                                >
                                    <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                                    {t('pcBoxes.addToTeam')}
                                </button>
                            )}

                            <Link to={`/pokemon/${inspectedEntry.id}`} className="btn btn-ghost btn-sm">
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                {t('pcBoxes.viewDex')}
                            </Link>

                            <button
                                type="button"
                                onClick={handleRemoveSlot}
                                className="btn btn-ghost btn-sm text-danger ml-auto"
                            >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                {t('pcBoxes.release')}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Pokémon Picker Sheet */}
            {pickerSlot !== null && (
                <BottomSheet
                    onClose={() => { setPickerSlot(null); setPickerQuery(''); }}
                    title={t('pcBoxes.pickPokemonTitle')}
                >
                    <div className="pc-box-picker">
                        <div className="pc-box-picker__search">
                            <Search className="h-4 w-4 text-muted" aria-hidden="true" />
                            <input
                                type="text"
                                autoFocus
                                value={pickerQuery}
                                onChange={(e) => setPickerQuery(e.target.value)}
                                placeholder={t('pcBoxes.searchPlaceholder')}
                                className="input-clean w-full"
                            />
                        </div>
                        <div className="pc-box-picker__grid custom-scrollbar">
                            {pickerResults.map((mon) => (
                                <button
                                    key={mon.id}
                                    type="button"
                                    onClick={() => handlePickPokemon(mon)}
                                    className="pc-box-picker__card"
                                >
                                    <Sprite
                                        src={getPokemonFrontSpriteUrl(mon.id)}
                                        alt=""
                                        className="h-12 w-12"
                                    />
                                    <span className="pc-box-picker__name truncate">{monLabel(mon.name)}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </BottomSheet>
            )}
        </section>
    );
}

export default PcBoxesView;
