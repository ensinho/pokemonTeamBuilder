import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Archive, Coffee, Crown, KeyRound, Megaphone, Puzzle, Scale, Search, Star, Trophy, Upload, X } from 'lucide-react';

import { PATCH_NOTES_VERSION } from '../../constants/theme';
import { RELEASES, CURRENT_RELEASE, PAST_RELEASES, formatReleaseMonth } from '../../constants/patchNotes';
import { useModalA11y } from '../../hooks/useModalA11y';
import { ChevronDownIcon, CloseIcon, DownloadIcon, FlowerIcon, HeartIcon, HomeIcon, MenuIcon, MessageIcon, PokeballIcon, SocialIcon, SparklesIcon, SwordsIcon } from '../icons';
import { ShinyBurst } from '../ShinyBurst';
import { useTranslation } from '../../hooks/useTranslation';
import { getGameLogo } from '../../assets/gameLogos';
import { typeColors, typeIcons } from '../../constants/types';
import { trainerSpriteUrl } from '../../utils/challengeView';
import { CHAMPION_FACES } from '../../utils/championFaces';
import '../../styles/champion-day.css';
import { BrandWordmark } from '../BrandWordmark';
import { LogoMark } from '../LogoMark';
import { Mascot } from '../Mascot';
import { ReceiptRow, ReceiptStamp } from '../mascot/Receipt';
import { PixelScene } from '../mascot/PixelScene';
import { SOCIAL_HANDLE, SOCIAL_LINKS } from '../../constants/social';
import { POKEAPI_SPRITES_BASE, SHOWDOWN_SPRITES_BASE } from '../../utils/assetHost';

const CHAMPIONS_LOGO = getGameLogo('champions');

const SPRITE_BASE = `${POKEAPI_SPRITES_BASE}/pokemon`;

// Champions Pokédex — the cover the user will look for in the picker, over the
// roster it unlocks. Same grammar as the other two visuals: tiles, then caption.
const ChampionsDexVisual = ({ language }) => {
    const pt = language === 'pt';
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center gap-2.5 bg-bg p-3" aria-hidden="true">
            <span className="flex h-10 w-32 items-center justify-center rounded-md bg-surface-raised p-1.5">
                <img src={CHAMPIONS_LOGO} alt="" className="max-h-full max-w-full object-contain" />
            </span>
            <div className="flex items-center gap-2">
                {[3, 727, 149].map((id) => (
                    <span key={id} className="relative flex h-12 w-12 items-center justify-center rounded-lg bg-surface-raised">
                        <img
                            src={`${SPRITE_BASE}/${id}.png`}
                            alt=""
                            className="h-10 w-10 object-contain"
                            style={{ imageRendering: 'pixelated' }}
                        />
                        {id === 3 && (
                            <span className="absolute -bottom-1 rounded-full bg-primary px-1.5 text-2xs font-bold uppercase text-on-primary tracking-[0.06em]">
                                Mega
                            </span>
                        )}
                    </span>
                ))}
            </div>
            <span className="font-mono text-2xs font-semibold tabular-nums text-muted">
                {pt ? '262 Pokémon · 208 espécies' : '262 Pokémon · 208 species'}
            </span>
        </div>
    );
};

// Reg M-C — the featured card of 1.15.0 (now in the history), so it is the one illustration that
// grows to fill its column: the Champions cover, the regulation, and the three
// Pokémon leading its ladder with the share of teams that run them (Smogon,
// September 2026, 1630+). Figures are the release's, not live data.
const REG_MC_LEADERS = [
    { id: 812, name: 'Rillaboom', pct: 46 },
    { id: 903, name: 'Sneasler', pct: 37 },
    { id: 727, name: 'Incineroar', pct: 31 },
];
const RegMcVisual = ({ language }) => {
    const pt = language === 'pt';
    return (
        <div className="flex h-full min-h-[13rem] flex-col justify-center gap-4 bg-bg p-5" aria-hidden="true">
            <div className="flex items-center justify-center gap-3">
                <span className="flex h-14 w-36 min-w-0 items-center justify-center rounded-md bg-surface-raised p-2 sm:w-44">
                    <img src={CHAMPIONS_LOGO} alt="" className="max-h-full max-w-full object-contain" />
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-primary-soft px-3 py-1 font-mono text-sm font-bold text-primary">Reg M-C</span>
            </div>
            {/* The ladder's top three, one equal column each: sprite, name, and a
                bar whose length is the share of teams that run it. */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {REG_MC_LEADERS.map(({ id, name, pct }) => (
                    <span key={id} className="flex min-w-0 flex-col items-center gap-2 rounded-lg bg-surface-raised px-2 py-3 sm:px-3">
                        <img
                            src={`${SPRITE_BASE}/${id}.png`}
                            alt=""
                            className="h-16 w-16 object-contain"
                            style={{ imageRendering: 'pixelated' }}
                        />
                        <span className="w-full truncate text-center text-2xs font-semibold text-fg sm:text-xs">{name}</span>
                        <span className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                            <span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-primary">{pct}%</span>
                    </span>
                ))}
            </div>
            <span className="text-center font-mono text-2xs font-semibold tabular-nums text-muted">
                {pt ? 'Ladder Smogon 1630+ · 1,6 mi de partidas · 80 torneios' : 'Smogon ladder 1630+ · 1.6M games · 80 tournaments'}
            </span>
        </div>
    );
};

// Playthrough mode — the whole point is what stops appearing, so show the same
// two cards with and without the meta pill.
const PlaythroughVisual = ({ t }) => (
    <div className="flex h-[9.5rem] flex-col items-center justify-center gap-2.5 bg-bg p-3" aria-hidden="true">
        <div className="flex items-center gap-2.5">
            {[25, 6].map((id) => (
                <span key={id} className="relative flex h-12 w-12 items-center justify-center rounded-lg bg-surface-raised">
                    <img src={`${SPRITE_BASE}/${id}.png`} alt="" className="h-10 w-10 object-contain" style={{ imageRendering: 'pixelated' }} />
                    <span className="absolute -bottom-1 rounded-full bg-primary px-1.5 text-2xs font-bold uppercase text-on-primary tracking-[0.06em]">
                        Meta
                    </span>
                </span>
            ))}
            <span className="px-1 text-sm font-bold text-muted">→</span>
            {[25, 6].map((id) => (
                <span key={id} className="flex h-12 w-12 items-center justify-center rounded-lg bg-surface-raised">
                    <img src={`${SPRITE_BASE}/${id}.png`} alt="" className="h-10 w-10 object-contain" style={{ imageRendering: 'pixelated' }} />
                </span>
            ))}
        </div>
        <span className="rounded-full bg-surface-raised px-2.5 py-1 text-2xs font-bold text-muted">
            {t('builder.playthroughBadge')}
        </span>
    </div>
);

// Pre-Fairy chart — the example from the suggestion that asked for it:
// Azumarill as it is today, then as it was in Gen 3.
const PreFairyVisual = ({ t }) => {
    const card = (types) => (
        <span className="flex flex-col items-center gap-1.5 rounded-lg bg-surface-raised px-2.5 py-2">
            <img src={`${SPRITE_BASE}/184.png`} alt="" className="h-10 w-10 object-contain" style={{ imageRendering: 'pixelated' }} />
            <span className="flex items-center gap-1">
                {types.map((type) => <img key={type} src={typeIcons[type]} alt="" className="h-4 w-4 rounded-full" />)}
            </span>
        </span>
    );
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center gap-2.5 bg-bg p-3" aria-hidden="true">
            <div className="flex items-center gap-2.5">
                {card(['water', 'fairy'])}
                <span className="px-1 text-sm font-bold text-muted">→</span>
                {card(['water'])}
            </div>
            <span className="rounded-full bg-surface-raised px-2.5 py-1 text-2xs font-bold text-muted">
                {t('builder.legacyTypesLabel')}
            </span>
        </div>
    );
};

// Account controls — the two buttons the profile card now has.
const AccountVisual = ({ t }) => (
    <div className="flex h-[9.5rem] flex-col items-center justify-center gap-2 bg-bg p-3" aria-hidden="true">
        <span className="flex w-48 items-center gap-2 rounded-md bg-surface-raised px-3 py-2 text-xs font-semibold text-fg">
            <KeyRound className="h-3.5 w-3.5 text-primary" />
            {t('profile.changePasswordBtn')}
        </span>
        <span className="flex w-48 items-center gap-2 rounded-md bg-surface-raised px-3 py-2 text-xs font-semibold text-danger">
            <CloseIcon className="h-3.5 w-3.5" />
            {t('profile.deleteAccountBtn')}
        </span>
    </div>
);

// The two games imported this release, side by side — each with its own
// starters so the pair reads as "two new games", not one entry with a footnote.
const NEW_GAMES = [
    { key: 'firered-leafgreen', label: 'FireRed / LeafGreen', count: 151, starters: [1, 4, 7] },
    { key: 'legends-za', label: 'Legends: Z-A', count: 412, starters: [650, 653, 656] },
];

// The tier list (1.26.0): three ranks, each led by its letter, starters on them.
const TIER_VISUAL_ROWS = [['S', [7, 4]], ['A', [1, 155, 393]], ['B', [152]]];
const TierListVisual = () => (
    <div className="flex h-[9.5rem] flex-col justify-center gap-1.5 bg-bg p-3" aria-hidden="true">
        {TIER_VISUAL_ROWS.map(([tier, ids]) => (
            <div key={tier} className="flex items-center gap-2 rounded-lg bg-surface-raised p-1">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/20 text-sm font-bold text-fg">{tier}</span>
                {ids.map((id) => (
                    <img key={id} src={`${SPRITE_BASE}/${id}.png`} alt="" className="h-8 w-8 object-contain" style={{ imageRendering: 'pixelated' }} />
                ))}
            </div>
        ))}
    </div>
);

// The day's belt (1.27.0): four games, the first two already caught.
const GAMES_DAY = [['Campeã', 'Champion', true], ['Puzzle', 'Puzzle', true], ['Quiz', 'Quiz', false], ['Tier list', 'Tier list', false]];
// 1.28.0 — "Fantasminha de plantão": the round's receipt on its pixel morning.
// It fills the featured card's cover (h-full, like the champions' day), the
// scene behind as its sky; the stamp steps aside on a phone, where the cover
// is the card's width alone.
const MascotShiftVisual = ({ language }) => {
    const pt = language === 'pt';
    return (
        <div className="relative flex h-full min-h-[13rem] w-full overflow-hidden bg-bg" aria-hidden="true">
            <PixelScene kind="morning" seed={5} className="absolute inset-0 h-full w-full" />
            <div className="relative flex w-full items-center justify-center gap-4 p-4">
                <Mascot size="lg" mood="feliz" pose="analisando" framing="body" seasonal={false} className="shrink-0" />
                <div className="receipt-share__paper w-56 min-w-0 shrink">
                    <ul className="receipt__rows">
                        <ReceiptRow label="Champion" value={pt ? 'time novo' : 'new team'} />
                        <ReceiptRow label="PokéPuzzle" value={pt ? 'aberto' : 'open'} />
                        <ReceiptRow label="Quiz" value={pt ? 'aberto' : 'open'} />
                        <ReceiptRow label="Bia" value={pt ? 'te passou' : 'passed you'} bold />
                    </ul>
                </div>
                <span className="hidden shrink-0 sm:block">
                    <ReceiptStamp mood="orgulhoso" hat="crown" gold sub={pt ? 'Dia completo' : 'Full day'} word={pt ? '4 de 4' : '4 of 4'} />
                </span>
            </div>
        </div>
    );
};

// 1.31.0 — Steven and the Mega of the day: Steven beside today's Mega (a
// Sunday's, Mega Metagross, the one that never changes) over the week's row —
// six days that change, and the Sunday that is always his.
const STEVEN_WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
// 1.32.0 — a saved team against a gym leader: the comparison's own grid, small.
const GYM_COMPARE_TEAM = [448, 94, 6];
const GYM_COMPARE_LEADER = [623, 477, 609];
const GYM_COMPARE_CELLS = [['up', 'flat', 'flat'], ['up', 'up', 'down'], ['up', 'down', 'up']];
const GYM_COMPARE_TONE = { up: 'var(--color-success)', flat: 'var(--color-muted)', down: 'var(--color-danger)' };
const GymCompareVisual = ({ language }) => (
    <div className="flex h-[12rem] flex-col items-center justify-center gap-2 bg-bg p-3" aria-hidden="true">
        <div className="grid grid-cols-4 gap-1">
            <span className="flex h-9 w-9 items-center justify-center">
                <img src={`${SHOWDOWN_SPRITES_BASE}/trainers/shauntal.png`} alt="" className="h-9 w-9 object-contain" style={{ imageRendering: 'pixelated' }} />
            </span>
            {GYM_COMPARE_LEADER.map((id) => <img key={id} src={`${SPRITE_BASE}/${id}.png`} alt="" className="h-9 w-9 object-contain" style={{ imageRendering: 'pixelated' }} />)}
            {GYM_COMPARE_TEAM.map((id, row) => (
                <React.Fragment key={id}>
                    <img src={`${SPRITE_BASE}/${id}.png`} alt="" className="h-9 w-9 object-contain" style={{ imageRendering: 'pixelated' }} />
                    {GYM_COMPARE_CELLS[row].map((cell, col) => (
                        <span key={col} className="flex h-9 w-9 items-center justify-center rounded-md" style={{ background: `color-mix(in srgb, ${GYM_COMPARE_TONE[cell]} 22%, var(--color-surface-raised))` }} />
                    ))}
                </React.Fragment>
            ))}
        </div>
        <span className="font-mono text-2xs font-semibold text-muted">
            {language === 'pt' ? 'seu time × a Shauntal' : 'your team × Shauntal'}
        </span>
    </div>
);

const StevenMegaVisual = ({ language }) => {
    const pt = language === 'pt';
    const days = pt ? ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    return (
        <div className="flex h-full min-h-[13rem] flex-col items-center justify-center gap-3 bg-bg p-5" aria-hidden="true">
            <div className="flex items-end gap-2">
                <img src={CHAMPION_FACES.steven} alt="" className="h-20 w-20 object-contain" style={{ imageRendering: 'pixelated' }} />
                <img src={`${SPRITE_BASE}/other/official-artwork/10076.png`} alt="" className="h-24 w-24 object-contain" />
            </div>
            <div className="flex gap-1">
                {STEVEN_WEEK.map((day, i) => (
                    <span
                        key={day}
                        className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-2xs font-bold ${day === 'sun' ? 'bg-primary text-on-primary' : 'bg-surface-raised text-muted'}`}
                    >
                        {days[i]}
                    </span>
                ))}
            </div>
            <span className="font-mono text-2xs font-semibold text-muted">
                {pt ? 'uma Mega por dia · domingo é sempre Metagross' : 'a Mega a day · Sunday is always Metagross'}
            </span>
        </div>
    );
};

// 1.30.0 — PokemonBuilder Wrapped: a slice of the story's night — the
// segments, the year in gold, the mascot holding out the present.
const WrappedVisual = () => (
    <div className="relative flex h-full min-h-[13rem] w-full items-center justify-center gap-6 overflow-hidden p-4" style={{ background: 'var(--intro-ground)', color: 'var(--mascot-white)' }} aria-hidden="true">
        <span className="absolute inset-x-4 top-3 flex gap-1">
            {[1, 1, 1, 0.5, 0, 0].map((fill, i) => (
                <span key={i} className="h-1 flex-1 overflow-hidden rounded-full" style={{ background: 'color-mix(in srgb, var(--mascot-white) 26%, transparent)' }}>
                    <span className="block h-full origin-left" style={{ background: 'var(--mascot-white)', transform: `scaleX(${fill})` }} />
                </span>
            ))}
        </span>
        <span className="flex flex-col gap-1">
            <span className="font-mono text-2xs font-bold uppercase tracking-widest" style={{ color: 'var(--intro-muted)' }}>Wrapped</span>
            <span className="font-mono text-5xl font-bold leading-none" style={{ color: 'var(--brand-gold)' }}>2026</span>
        </span>
        <Mascot size="xl" mood="animado" pose="segurandoPresente" framing="body" seasonal={false} className="shrink-0" />
    </div>
);

const GamesDayVisual = ({ language }) => (
    <div className="flex h-[9.5rem] items-center justify-center gap-4 bg-bg p-3" aria-hidden="true">
        {GAMES_DAY.map(([pt, en, caught]) => (
            <div key={en} className="flex flex-col items-center gap-2">
                {caught ? (
                    <span className="relative block h-10 w-10 overflow-hidden rounded-full bg-fg">
                        <span className="absolute inset-x-0 top-0 block h-1/2 bg-primary" />
                        <span className="absolute inset-x-0 top-1/2 block h-1 -translate-y-1/2 bg-bg" />
                        <span className="absolute left-1/2 top-1/2 block h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-fg" />
                    </span>
                ) : (
                    <span className="block h-10 w-10 rounded-full border-2 border-dashed border-border-strong" />
                )}
                <span className={`text-2xs font-semibold ${caught ? 'text-fg' : 'text-muted'}`}>{language === 'pt' ? pt : en}</span>
            </div>
        ))}
    </div>
);

const NewGamesVisual = ({ language }) => {
    const pt = language === 'pt';
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center gap-2.5 bg-bg p-3" aria-hidden="true">
            <div className="flex w-full items-stretch justify-center gap-2">
                {NEW_GAMES.map((game) => (
                    <div key={game.key} className="flex flex-1 flex-col items-center gap-1.5 rounded-lg bg-surface-raised p-2">
                        <div className="flex items-center gap-1">
                            {game.starters.map((id) => (
                                <img
                                    key={id}
                                    src={`${SPRITE_BASE}/${id}.png`}
                                    alt=""
                                    className="h-8 w-8 object-contain"
                                    style={{ imageRendering: 'pixelated' }}
                                />
                            ))}
                        </div>
                        <span className="text-2xs font-bold leading-tight text-fg">{game.label}</span>
                        <span className="font-mono text-2xs font-semibold tabular-nums text-muted">
                            {game.count} Pokémon
                        </span>
                    </div>
                ))}
            </div>
            <span className="font-mono text-2xs font-semibold tabular-nums text-muted">
                {pt ? '2 jogos novos no seletor' : '2 new games in the picker'}
            </span>
        </div>
    );
};

// One build row in TeraVisual. Module scope, so it is one component type and
// not a new one per render (which remounted it every time).
const TeraRow = ({ fields, faded }) => (
    <div className={`flex flex-col gap-1 rounded-lg bg-surface-raised p-2 ${faded ? 'opacity-60' : ''}`}>
        {fields.map((f) => (
            <span key={f.label} className="flex items-baseline justify-between gap-3 text-2xs">
                <span className="font-semibold text-muted">{f.label}</span>
                <span className="font-mono text-fg">{f.value}</span>
            </span>
        ))}
    </div>
);

// Tera Type — shown as what the build row looks like with it and without it.
const TeraVisual = ({ language }) => {
    const pt = language === 'pt';
    const base = [
        { label: pt ? 'Item' : 'Item', value: 'Life Orb' },
        { label: pt ? 'Natureza' : 'Nature', value: 'Jolly' },
    ];
    const tera = { label: pt ? 'Tipo Tera' : 'Tera Type', value: 'Steel' };
    return (
        <div className="flex h-[9.5rem] items-center justify-center gap-2.5 bg-bg p-3" aria-hidden="true">
            <div className="w-[8.5rem]"><TeraRow fields={[...base, tera]} /></div>
            <span className="text-sm font-bold text-muted">→</span>
            <div className="w-[8.5rem]"><TeraRow fields={base} /></div>
        </div>
    );
};

// Re-readable announcements — a sketch of the version list this modal now keeps.
const HistoryVisual = ({ language }) => (
    <div className="flex h-[9.5rem] flex-col items-center justify-center gap-1.5 bg-bg p-3" aria-hidden="true">
        {RELEASES.slice(0, 4).map((release, index) => (
            <div
                key={release.version}
                className={`flex w-full max-w-[13rem] items-center gap-2 rounded-md px-2 py-1 ${index === 0 ? 'bg-primary-soft' : 'bg-surface-raised'}`}
            >
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${index === 0 ? 'bg-primary' : 'bg-muted'}`} />
                <span className={`font-mono text-2xs font-bold tabular-nums ${index === 0 ? 'text-primary' : 'text-fg'}`}>
                    {release.version}
                </span>
                <span className="ml-auto truncate text-2xs text-muted">
                    {formatReleaseMonth(release.month, language)}
                </span>
            </div>
        ))}
        <span className="mt-0.5 text-2xs font-semibold text-muted">
            {language === 'pt' ? 'Histórico completo no modal' : 'Full history in this modal'}
        </span>
    </div>
);

// Open forum invites — two trainers who were never friends, and the invite card
// that put them in the same battle.
const InvitesVisual = ({ t, language }) => {
    const pt = language === 'pt';
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center gap-2.5 bg-bg p-3" aria-hidden="true">
            <div className="flex w-full max-w-[15rem] items-center justify-between gap-2 rounded-lg bg-surface-raised px-2.5 py-2">
                <span className="flex items-center gap-1.5 text-2xs font-bold text-fg">
                    <SwordsIcon className="h-3.5 w-3.5 shrink-0 text-primary" />
                    {t('forum.inviteTitle')}
                </span>
                <span className="rounded-full bg-primary px-2 py-0.5 text-2xs font-bold uppercase text-on-primary tracking-[0.06em]">
                    {t('forum.inviteAccept')}
                </span>
            </div>
            <div className="flex items-center gap-3">
                {[6, 9].map((id, i) => (
                    <React.Fragment key={id}>
                        {i === 1 && <span className="font-mono text-2xs font-bold text-muted">VS</span>}
                        <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-surface-raised">
                            <img
                                src={`${SPRITE_BASE}/${id}.png`}
                                alt=""
                                className="h-10 w-10 object-contain"
                                style={{ imageRendering: 'pixelated' }}
                            />
                        </span>
                    </React.Fragment>
                ))}
            </div>
            <span className="font-mono text-2xs font-semibold tabular-nums text-muted">
                {pt ? 'primeiro a aceitar entra' : 'first to accept takes it'}
            </span>
        </div>
    );
};

// Threads opening on the newest message.
const LatestVisual = ({ language }) => {
    const pt = language === 'pt';
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center gap-1.5 bg-bg p-3" aria-hidden="true">
            {[0, 1, 2].map((i) => (
                <div key={i} className="flex w-full max-w-[13rem] items-center gap-2 rounded-md bg-surface-raised px-2 py-1 opacity-60">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-muted" />
                    <span className="h-1 flex-1 rounded-full bg-muted/40" />
                </div>
            ))}
            <div className="flex w-full max-w-[13rem] items-center gap-2 rounded-md bg-primary-soft px-2 py-1">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span className="h-1 flex-1 rounded-full bg-primary/50" />
                <ChevronDownIcon className="h-3 w-3 shrink-0 text-primary" />
            </div>
            <span className="mt-0.5 font-mono text-2xs font-semibold text-muted">
                {pt ? 'abre na mais recente' : 'opens on the newest'}
            </span>
        </div>
    );
};

// Sharing a PokéPuzzle board — the grid travels, the answer does not.
const PuzzleShareVisual = ({ language }) => {
    const pt = language === 'pt';
    // Four attempts taken, four never needed — the same shape the forum card
    // draws, so the announcement shows the thing that actually ships.
    const rows = ['aapaaaa', 'apacaaa', 'ccacpaa', 'ccccccc', '', '', '', ''];
    const tone = { c: 'bg-success', p: 'bg-warning', a: 'bg-border' };
    const pending = 'aaaaaaa';
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center gap-2.5 bg-bg p-3" aria-hidden="true">
            <div className="flex flex-col gap-0.5 rounded-lg bg-surface-raised p-2.5">
                {rows.map((row, rowIndex) => (
                    <div key={rowIndex} className="flex gap-0.5">
                        {(row || pending).split('').map((code, cellIndex) => (
                            <span
                                key={cellIndex}
                                className={`h-2 w-2 rounded-sm bg-border ${row ? tone[code] : 'opacity-40'}`}
                            />
                        ))}
                    </div>
                ))}
            </div>
            <span className="font-mono text-2xs font-semibold tabular-nums text-muted">
                {pt ? '4/8 · sem spoiler' : '4/8 · no spoilers'}
            </span>
        </div>
    );
};

// Every Smogon tier in Meta & Usage — the tier list the picker now carries, over
// the rating bands each of them can be read at. Both halves are the feature, so
// both are drawn rather than described.
const SmogonTiersVisual = ({ language }) => {
    const pt = language === 'pt';
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center gap-2 bg-bg p-3" aria-hidden="true">
            <div className="flex max-w-[15rem] flex-wrap justify-center gap-1">
                {['OU', 'Ubers', 'UU', 'RU', 'NU', 'PU', 'ZU', 'LC', 'Doubles', 'Monotype'].map((tier, i) => (
                    <span
                        key={tier}
                        className={`rounded-full px-2 py-0.5 text-2xs font-bold ${
                            i === 0 ? 'bg-primary text-on-primary' : 'bg-surface-raised text-muted'
                        }`}
                    >
                        {tier}
                    </span>
                ))}
            </div>
            <div className="flex items-center gap-0.5 overflow-hidden rounded-md bg-surface-raised p-0.5">
                {['0', '1500', '1695', '1825'].map((band, i) => (
                    <span
                        key={band}
                        className={`rounded px-1.5 py-0.5 font-mono text-2xs font-bold tabular-nums ${
                            i === 2 ? 'bg-primary text-on-primary' : 'text-muted'
                        }`}
                    >
                        {band === '0' ? (pt ? 'Todos' : 'All') : `${band}+`}
                    </span>
                ))}
            </div>
            <span className="font-mono text-2xs font-semibold text-muted">
                {pt ? 'dados reais, atualizados todo dia' : 'real data, refreshed daily'}
            </span>
        </div>
    );
};

// The builder's tier filter — the roster narrowing is the whole point, so the
// visual is the list shrinking: a tier chip picked, and a dex that answers.
const TierFilterVisual = ({ language }) => {
    const pt = language === 'pt';
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center gap-2.5 bg-bg p-3" aria-hidden="true">
            <div className="flex items-center gap-1">
                {['OU', 'UU', 'LC'].map((tier, i) => (
                    <span
                        key={tier}
                        className={`rounded-full px-2.5 py-0.5 text-2xs font-bold ${
                            i === 0 ? 'bg-primary text-on-primary' : 'bg-surface-raised text-muted'
                        }`}
                    >
                        {tier}
                    </span>
                ))}
            </div>
            <div className="flex items-center gap-2">
                {[984, 1000, 1006].map((id) => (
                    <span key={id} className="flex h-11 w-11 items-center justify-center rounded-lg bg-surface-raised">
                        <img src={`${SPRITE_BASE}/${id}.png`} alt="" className="h-9 w-9 object-contain" style={{ imageRendering: 'pixelated' }} />
                    </span>
                ))}
                {/* The ones the tier rules out, greyed rather than gone — the
                    filter is a restriction, and showing what it removes is
                    what makes it read as one. */}
                {[1007, 890].map((id) => (
                    <span key={id} className="flex h-11 w-11 items-center justify-center rounded-lg bg-surface-raised opacity-25">
                        <img src={`${SPRITE_BASE}/${id}.png`} alt="" className="h-9 w-9 object-contain grayscale" style={{ imageRendering: 'pixelated' }} />
                    </span>
                ))}
            </div>
            <span className="font-mono text-2xs font-semibold text-muted">
                {pt ? 'só o que é legal na tier' : 'only what the tier allows'}
            </span>
        </div>
    );
};

// The 1.13 visuals are drawn with the shipped primitives themselves (the real
// .segmented thumb, .switch knob, .loader and shiny burst), so the note shows
// the feel it announces rather than a picture of it. A note is one big button,
// so these are decorative spans (never nested controls) that step on a timer —
// and hold still for anyone who prefers reduced motion.
function useDemoStep(count, ms = 1100) {
    const [step, setStep] = useState(0);
    useEffect(() => {
        if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
        const id = window.setInterval(() => setStep((value) => (value + 1) % count), ms);
        return () => window.clearInterval(id);
    }, [count, ms]);
    return step;
}

const MaterialVisual = ({ language }) => {
    const pt = language === 'pt';
    const step = useDemoStep(6);
    const options = pt ? ['Uso', 'A–Z', 'Tipos'] : ['Usage', 'A–Z', 'Types'];
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center gap-3 bg-bg p-3" aria-hidden="true">
            <span className="segmented segmented--sm">
                {options.map((option, index) => (
                    <span key={option} className={`segmented__item ${index === step % 3 ? 'is-active' : ''}`}>{option}</span>
                ))}
            </span>
            <span className="flex items-center gap-5">
                <span className="switch" aria-checked={step % 2 === 1}>
                    <span className="switch__track"><span className="switch__knob" /></span>
                </span>
                <span className="loader loader--sm"><PokeballIcon className="loader__ball" /></span>
                <span className={`relative inline-flex text-warning ${step % 3 === 0 ? 'is-bursting' : ''}`}>
                    <Star className="h-5 w-5" fill="currentColor" />
                    {step % 3 === 0 && <ShinyBurst key={step} />}
                </span>
            </span>
            <span className="font-mono text-2xs font-semibold text-muted">
                {pt ? 'tudo em mola de verdade' : 'every move on a real spring'}
            </span>
        </div>
    );
};

// The palette as it answers "char": the Charmander line in dex order, the way
// the real search ranks it. Static sprites, like the other illustrations.
const IS_APPLE = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || '');

const SearchVisual = () => {
    const rows = [[4, 'Charmander'], [5, 'Charmeleon'], [6, 'Charizard']];
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center bg-bg p-3" aria-hidden="true">
            <span className="flex w-[15rem] max-w-full flex-col overflow-hidden rounded-lg bg-surface-raised shadow-sm">
                <span className="flex items-center gap-2 px-2.5 py-1.5 text-2xs text-fg">
                    <Search className="h-3 w-3 text-muted" />
                    char
                    <span className="ml-auto rounded bg-surface px-1 font-mono text-2xs text-muted">{IS_APPLE ? '⌘K' : 'Ctrl K'}</span>
                </span>
                {rows.map(([id, name], index) => (
                    <span key={id} className={`flex items-center gap-2 px-2.5 py-1 ${index === 0 ? 'bg-surface-active' : ''}`}>
                        <img src={`${SPRITE_BASE}/${id}.png`} alt="" className="h-6 w-6 object-contain" style={{ imageRendering: 'pixelated' }} />
                        <span className="text-2xs font-semibold text-fg">{name}</span>
                        <span className="ml-auto font-mono text-2xs text-muted">#{String(id).padStart(4, '0')}</span>
                    </span>
                ))}
            </span>
        </div>
    );
};

// Team comparison: two teams, the split of their duels, and a corner of the
// one-on-one grid (green = the left team wins that duel, red = it loses).
const CompareVisual = ({ language }) => {
    const pt = language === 'pt';
    const cells = ['win', 'loss', 'win', 'even', 'win', 'loss', 'win', 'win', 'loss'];
    const tone = {
        win: 'color-mix(in srgb, var(--color-success) 30%, var(--color-surface-raised))',
        loss: 'color-mix(in srgb, var(--color-danger) 30%, var(--color-surface-raised))',
        even: 'var(--color-surface-raised)',
    };
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center gap-2 bg-bg p-3" aria-hidden="true">
            <span className="flex w-[15rem] max-w-full items-center justify-between text-2xs font-semibold text-fg">
                <span>{pt ? 'Chuva' : 'Rain'}</span>
                <span className="font-mono text-muted">vs</span>
                <span>{pt ? 'Sol' : 'Sun'}</span>
            </span>
            <span className="flex h-1.5 w-[15rem] max-w-full gap-0.5 overflow-hidden rounded-full">
                <span className="bg-success" style={{ flexGrow: 5 }} />
                <span className="bg-danger" style={{ flexGrow: 3 }} />
            </span>
            <span className="grid grid-cols-3 gap-1">
                {cells.map((cell, i) => (
                    <span key={i} className="flex h-6 w-9 items-center justify-center rounded font-mono text-2xs text-fg" style={{ background: tone[cell] }}>
                        {cell === 'win' ? '2×' : cell === 'loss' ? '½×' : '1×'}
                    </span>
                ))}
            </span>
        </div>
    );
};

const DelightVisual = ({ language }) => {
    const pt = language === 'pt';
    const step = useDemoStep(2, 1400);
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center gap-3 overflow-hidden bg-bg p-3" aria-hidden="true">
            {/* A toast nudged sideways and back: the swipe it now answers to. */}
            <span
                className="flex w-[15rem] max-w-full items-center gap-2.5 rounded-lg bg-surface-raised p-2.5 shadow-sm transition-transform duration-500 ease-out"
                style={{ transform: `translateX(${step ? '1.5rem' : '0'})` }}
            >
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    <SwordsIcon className="h-3.5 w-3.5" />
                </span>
                <span className="flex-1 text-2xs font-semibold text-fg">{pt ? 'Equipe limpa' : 'Team cleared'}</span>
                <span className="rounded-md bg-primary px-2 py-1 text-2xs font-bold text-on-primary">{pt ? 'Desfazer' : 'Undo'}</span>
            </span>
            <span className="font-mono text-2xs font-semibold text-muted">
                {pt ? 'desfazer · deslizar · brilho shiny' : 'undo · swipe · shiny sparkle'}
            </span>
        </div>
    );
};

const DockVisual = ({ language }) => {
    const pt = language === 'pt';
    const tabs = [
        { key: 'home', label: pt ? 'Início' : 'Home', icon: <HomeIcon className="h-4 w-4" /> },
        { key: 'builder', label: pt ? 'Construtor' : 'Builder', icon: <SwordsIcon className="h-4 w-4" /> },
        { key: 'dex', label: 'Pokédex', icon: <PokeballIcon className="h-4 w-4" /> },
        { key: 'puzzle', label: 'Puzzle', icon: <Puzzle className="h-4 w-4" />, active: true },
        { key: 'more', label: pt ? 'Mais' : 'More', icon: <MenuIcon className="h-4 w-4" /> },
    ];
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center gap-2.5 bg-bg p-3" aria-hidden="true">
            <span className="flex items-center gap-0.5 rounded-full bg-surface-raised p-1 shadow-sm">
                {tabs.map(({ key, label, icon, active }) => (
                    <span
                        key={key}
                        className={`flex w-12 flex-col items-center gap-0.5 rounded-full py-1.5 ${active ? 'bg-primary-soft text-primary' : 'text-muted'}`}
                    >
                        {icon}
                        <span className="max-w-full truncate px-0.5 font-mono text-2xs font-semibold">{label}</span>
                    </span>
                ))}
            </span>
            <span className="font-mono text-2xs font-semibold text-muted">
                {pt ? 'o desafio do dia ao alcance do polegar' : "today's challenge under your thumb"}
            </span>
        </div>
    );
};

// The Champion Challenge — Cynthia (her DS battle sprite) against her ace, and
// the line that brings people back: a new team every midnight.
// 1.25.0: the champions' day as the Home shows it — each champion's face,
// their two boards (a gold crown won, an ✕ lost, a dashed ball to play) and
// the count. Drawn in the Home's own classes so the note matches the screen.
const ChampionsDayVisual = () => (
    <div className="flex h-full min-h-[13rem] flex-col items-center justify-center gap-3 bg-bg p-5" aria-hidden="true">
        {[
            { id: 'cynthia', name: 'Cynthia', slots: ['won', 'won'] },
            { id: 'blue', name: 'Blue', slots: ['lost', 'pending'] },
        ].map((row) => (
            <div key={row.id} className="flex w-full max-w-[17rem] items-center gap-3 rounded-lg bg-surface-raised px-3 py-2">
                <span className="champion-face"><img src={CHAMPION_FACES[row.id]} alt="" className="champion-face__img" /></span>
                <span className="flex-1 text-sm font-semibold text-fg">{row.name}</span>
                <span className="challenge-boards is-compact">
                    <span className="challenge-boards__count">{row.slots.filter((s) => s !== 'pending').length}/2</span>
                    {row.slots.map((status, i) => (
                        <span key={i} className={`challenge-boards__slot is-${status}`}>
                            <span className="challenge-boards__mark">
                                {status === 'won' ? <Crown /> : status === 'lost' ? <X /> : (
                                    <svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" className="challenge-boards__rim" /><path d="M2 8h12" className="challenge-boards__rim" /></svg>
                                )}
                            </span>
                        </span>
                    ))}
                </span>
            </div>
        ))}
    </div>
);

const ChallengeVisual = ({ language }) => {
    const pt = language === 'pt';
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center gap-2.5 bg-bg p-3" aria-hidden="true">
            <div className="flex items-center gap-3">
                <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-surface-raised">
                    <img src={trainerSpriteUrl('cynthia-gen4')} alt="" className="h-12 w-12 object-contain" style={{ imageRendering: 'pixelated' }} />
                </span>
                <span className="font-mono text-2xs font-bold text-muted">VS</span>
                <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-surface-raised">
                    <img src={`${SPRITE_BASE}/445.png`} alt="" className="h-12 w-12 object-contain" style={{ imageRendering: 'pixelated' }} />
                </span>
            </div>
            <span className="font-mono text-2xs font-semibold tabular-nums text-muted">
                {pt ? 'um time novo à meia-noite' : 'a new team at midnight'}
            </span>
        </div>
    );
};

// 1.18.0: the new name, as the splash and the landing show it — the Gengar
// beside the wordmark — over the look it arrived with: three filled team
// slots wearing the sticker (Neon Sticker's brand layer, `.sticker`).
const BrandVisual = () => (
    <div className="flex h-full min-h-[13rem] flex-col items-center justify-center gap-5 bg-bg p-5" aria-hidden="true">
        <div className="flex min-w-0 max-w-full items-center gap-3">
            <LogoMark sizes="3rem" className="h-12 w-12 shrink-0" />
            <BrandWordmark className="block h-auto w-52 min-w-0 max-w-full" />
        </div>
        <div className="flex items-center gap-3">
            {[6, 94, 445].map((id) => (
                <span key={id} className="sticker flex h-14 w-14 items-center justify-center bg-surface-raised">
                    <img
                        src={`${SPRITE_BASE}/${id}.png`}
                        alt=""
                        className="h-12 w-12 object-contain"
                        style={{ imageRendering: 'pixelated' }}
                    />
                </span>
            ))}
        </div>
        <span className="font-mono text-2xs font-semibold text-muted">pokemonbuilder.app</span>
    </div>
);

// 1.17.0: you and a friend on the VS card, and the one tap that starts it.
const VersusVisual = ({ language }) => {
    const pt = language === 'pt';
    return (
        <div className="flex h-[9.5rem] flex-col items-center justify-center gap-2.5 bg-bg p-3" aria-hidden="true">
            <div className="flex items-center gap-3">
                {[6, 9].map((id, i) => (
                    <React.Fragment key={id}>
                        {i === 1 && <span className="font-mono text-base font-bold italic text-primary">VS</span>}
                        <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-surface-raised">
                            <img
                                src={`${SPRITE_BASE}/${id}.png`}
                                alt=""
                                className="h-12 w-12 object-contain"
                                style={{ imageRendering: 'pixelated' }}
                            />
                        </span>
                    </React.Fragment>
                ))}
            </div>
            <span className="rounded-full bg-primary px-3 py-0.5 text-2xs font-bold uppercase text-on-primary tracking-[0.06em]">
                {pt ? 'Lutar!' : 'Fight!'}
            </span>
            <span className="font-mono text-2xs font-semibold text-muted">
                {pt ? 'aceitou, já está batalhando' : 'accept, and you are battling'}
            </span>
        </div>
    );
};

// 1.20.0: the Buy Me a Coffee cover, in the reader's language (it carries a line of text).
const SupportVisual = ({ language }) => (
    <img
        src={`${import.meta.env.BASE_URL}support-cover-${language === 'pt' ? 'pt' : 'en'}.webp`}
        width={1600}
        height={400}
        alt=""
        decoding="async"
        className="block h-auto w-full"
    />
);

// 1.22.0: the project's profiles as a number saved in the Pokégear — the ghost
// waving between the two networks, the games' "registered!" line (the note's
// `cta`), and the one handle both answer to.
const SocialVisual = ({ t }) => (
    <div className="flex h-full min-h-[13rem] flex-col items-center justify-center gap-3 bg-bg p-5" aria-hidden="true">
        <div className="flex items-center gap-5">
            {SOCIAL_LINKS.map(({ id }, i) => (
                <React.Fragment key={id}>
                    {i === 1 && <Mascot size="xl" framing="body" mood="acenando" seasonal={false} />}
                    <span className="sticker flex h-14 w-14 items-center justify-center bg-surface-raised text-fg">
                        <SocialIcon id={id} className="h-6 w-6" />
                    </span>
                </React.Fragment>
            ))}
        </div>
        <span className="rounded-full bg-primary px-3 py-0.5 text-2xs font-bold uppercase text-on-primary tracking-[0.06em]">
            {t('patchNotes.socialCta')}
        </span>
        <span className="font-mono text-base font-bold text-fg">{SOCIAL_HANDLE}</span>
    </div>
);

// 1.23.0: the desktop Pokédex entry, pocket-sized — the hero in Garchomp's type
// colours (canon, mixed into tokens like the real one), the artwork as the
// protagonist, and the tab strip under it with Data underlined.
const PokedexDeskVisual = ({ language }) => {
    const pt = language === 'pt';
    const tabs = pt ? ['Dados', 'Golpes', 'Sprites'] : ['Data', 'Moves', 'Sprites'];
    return (
        <div className="flex h-full min-h-[13rem] flex-col items-center justify-center gap-2 bg-bg p-4" aria-hidden="true">
            <span
                className="flex w-[17rem] max-w-full items-center gap-3 rounded-xl p-3"
                style={{ background: `linear-gradient(120deg, color-mix(in srgb, ${typeColors.dragon} 26%, var(--color-surface)), color-mix(in srgb, ${typeColors.ground} 10%, var(--color-surface)))` }}
            >
                <img
                    src={`${SPRITE_BASE}/other/official-artwork/445.png`}
                    alt=""
                    className="h-20 w-20 shrink-0 object-contain"
                />
                <span className="flex min-w-0 flex-col gap-1">
                    <span className="font-mono text-2xs text-muted">#0445</span>
                    <span className="text-base font-bold text-fg" style={{ fontFamily: 'var(--font-heading)' }}>Garchomp</span>
                    <span className="flex gap-1">
                        {['dragon', 'ground'].map((type) => (
                            <img key={type} src={typeIcons[type]} alt="" className="h-4 w-4" />
                        ))}
                    </span>
                    <span className="mt-1 flex items-center gap-1.5">
                        <span className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-raised">
                            <span className="block h-full w-[51%] rounded-full bg-accent" />
                        </span>
                        <span className="font-mono text-2xs text-fg">130</span>
                    </span>
                </span>
            </span>
            <span className="flex w-[17rem] max-w-full gap-4 px-1 text-2xs font-semibold text-muted">
                {tabs.map((tab, index) => (
                    <span key={tab} className={index === 0 ? 'border-b-2 border-primary pb-0.5 text-fg' : 'pb-0.5'}>{tab}</span>
                ))}
                <span className="ml-auto font-mono">← →</span>
            </span>
        </div>
    );
};

// 1.24.0: the mascot gets his body. The icon's line drawing is there first;
// it gives way to the 3D bot, who rises gently and waves once — then stays
// alive (breathing, looking at the pointer) with room around him to move.
// Under reduced motion the bot is simply there (mascot.css).
const MascotBotVisual = () => (
    <div className="patch-bot" aria-hidden="true">
        <span className="patch-bot__glow" />
        <span className="patch-bot__line"><Mascot size="xl" framing="head" bot={false} seasonal={false} /></span>
        <span className="patch-bot__body"><Mascot size="xl" framing="head" mood="feliz" play="wave" interactive seasonal={false} /></span>
    </div>
);

// 1.29.0 — PC Boxes Organizer + Per-Game Pokédex Tracker (Emerald vs FireRed).
const BOX_PREVIEW_IDS = [252, 10100, 94, 4, 282, 25];
const BoxesDexVisual = ({ language }) => {
    const pt = language === 'pt';
    const games = [
        { name: 'Emerald', caught: 142, total: 202, pct: 70 },
        { name: 'FireRed', caught: 96, total: 151, pct: 64 },
    ];
    return (
        <div className="flex h-[10.5rem] flex-col items-center justify-center gap-2 bg-bg p-3" aria-hidden="true">
            <div className="grid w-full max-w-[18rem] grid-cols-6 gap-1.5 rounded-lg bg-surface-raised p-1.5">
                {BOX_PREVIEW_IDS.map((id) => (
                    <span key={id} className="flex aspect-square items-center justify-center rounded-md bg-surface">
                        <img
                            src={`${SPRITE_BASE}/${id}.png`}
                            alt=""
                            className="h-8 w-8 object-contain"
                            style={{ imageRendering: 'pixelated' }}
                        />
                    </span>
                ))}
            </div>
            <div className="flex w-full max-w-[18rem] flex-col gap-1">
                {games.map((g) => (
                    <div key={g.name} className="flex items-center gap-2 rounded-md bg-surface-raised px-2 py-1">
                        <span className="w-14 shrink-0 text-2xs font-bold text-fg">{g.name}</span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
                            <span className="block h-full rounded-full bg-primary" style={{ width: `${g.pct}%` }} />
                        </span>
                        <span className="font-mono text-2xs font-semibold tabular-nums text-muted">{g.caught}/{g.total}</span>
                    </div>
                ))}
            </div>
            <span className="font-mono text-2xs font-semibold text-muted">
                {pt ? 'Caixas de 30 espaços · Pokédex por jogo' : '30-slot PC boxes · per-game Pokédex'}
            </span>
        </div>
    );
};

// 1.29.0 — Interactive apology banner: worried-yet-happy mascot (work + uni
// schedule), responds when tapped or clicked with a grateful wave & smile.
const MascotApologyBanner = ({ message, t }) => {
    const [cheered, setCheered] = useState(false);
    const [waveTick, setWaveTick] = useState(0);

    const handleInteract = () => {
        setCheered((prev) => !prev);
        setWaveTick((n) => n + 1);
    };

    return (
        <div className="flex items-center gap-3 rounded-xl bg-surface-raised px-3 py-2.5 text-left">
            <button
                type="button"
                onClick={handleInteract}
                aria-pressed={cheered}
                aria-label={t('patchNotes.v129MascotInteractAria')}
                title={t('patchNotes.v129MascotInteractAria')}
                className="relative shrink-0 rounded-xl bg-surface p-1 transition-colors duration-150 hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
                <Mascot
                    size="sm"
                    framing="body"
                    mood={cheered ? 'aliviado' : 'preocupado'}
                    pose={cheered ? 'comemorando' : 'acenando'}
                    play={waveTick > 0 ? 'wave' : undefined}
                    playKey={waveTick}
                    interactive
                    seasonal={false}
                />
            </button>
            <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-xs text-fg leading-snug sm:text-sm">{message}</p>
                <button
                    type="button"
                    onClick={handleInteract}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                >
                    <span>{cheered ? t('patchNotes.v129MascotHappyReply') : t('patchNotes.v129MascotTapHint')}</span>
                </button>
            </div>
        </div>
    );
};

// Ledger `icon` / `visual` names → components. Keeps constants/patchNotes.js
// free of JSX so it can be imported anywhere (and unit-tested).
const NOTE_ICONS = {
    archive: Archive,
    pokeball: PokeballIcon,
    sparkles: SparklesIcon,
    heart: HeartIcon,
    flower: FlowerIcon,
    swords: SwordsIcon,
    message: MessageIcon,
    puzzle: Puzzle,
    search: Search,
    key: KeyRound,
    crown: Crown,
    trophy: Trophy,
    scale: Scale,
    coffee: Coffee,
    megaphone: Megaphone,
    upload: Upload,
};

const NOTE_VISUALS = {
    gymCompare: GymCompareVisual,
    stevenMega: StevenMegaVisual,
    wrapped: WrappedVisual,
    boxesDex: BoxesDexVisual,
    gamesDay: GamesDayVisual,
    mascotShift: MascotShiftVisual,
    tierList: TierListVisual,
    brand: BrandVisual,
    champions: ChampionsDexVisual,
    playthrough: PlaythroughVisual,
    newGames: NewGamesVisual,
    tera: TeraVisual,
    history: HistoryVisual,
    invites: InvitesVisual,
    latest: LatestVisual,
    puzzleShare: PuzzleShareVisual,
    smogonTiers: SmogonTiersVisual,
    tierFilter: TierFilterVisual,
    material: MaterialVisual,
    delight: DelightVisual,
    dock: DockVisual,
    search: SearchVisual,
    preFairy: PreFairyVisual,
    account: AccountVisual,
    challenge: ChallengeVisual,
    versus: VersusVisual,
    regMc: RegMcVisual,
    compare: CompareVisual,
    support: SupportVisual,
    social: SocialVisual,
    pokedexDesk: PokedexDeskVisual,
    mascotBot: MascotBotVisual,
    championsDay: ChampionsDayVisual,
};

// One "what's new" card. The featured one carries its illustration and grows to
// the height of the column beside it; the side ones are icon, title, text and
// call to action, so three of them stack into identical rows. Either way the
// call to action sits on the card's bottom edge, so the cards line up across.
function NoteCard({ note, featured = false, alone = false, onActivate, expanded, colors, t, language }) {
    const { title, description, cta } = note;
    const NoteIcon = note.Icon;
    const NoteVisual = note.Visual;
    // A note with `links` holds one real link per destination (the social
    // profiles), so the card itself is not a control: a plain box around them.
    if (note.links) {
        return (
            <div className="flex h-full w-full flex-col rounded-xl bg-surface-raised p-4 text-left">
                {featured && NoteVisual && (
                    <div className="mb-3 flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-lg bg-surface">
                        <NoteVisual colors={colors} t={t} language={language} />
                    </div>
                )}
                <div className="mb-1 flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary" aria-hidden="true">
                        <NoteIcon className="h-4 w-4" />
                    </span>
                    <h3 className={`font-bold text-primary${featured ? ' text-lg' : ''}`}>{title}</h3>
                </div>
                <p className="text-sm text-fg">{description}</p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {note.links.map(({ id, name, href }) => (
                        <a key={id} href={href} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                            <SocialIcon id={id} className="h-4 w-4" />
                            {t('patchNotes.socialFollow', { network: name })}
                        </a>
                    ))}
                </div>
            </div>
        );
    }
    // A note with `href` leaves the site: a real link. Featured, it is a centred
    // card under its cover with a real button; beside the featured note it keeps
    // the side notes' row layout.
    // Alone beside the featured note (1.26.0: the tier list and the donation
    // card, Enzo), a link note takes the centred form too — the cup, the
    // title, a real button — and keeps its pull instead of a quiet row.
    // `prominent` (1.28.0, Enzo): the donation card keeps that form — the cup and
    // the purple button — even beside another note, so it stays the side's focus.
    const centred = Boolean(note.href) && (featured || alone || note.prominent);
    const Card = note.href ? 'a' : 'button';
    const cardProps = note.href
        ? { href: note.href, target: '_blank', rel: 'noopener noreferrer' }
        : { type: 'button', onClick: onActivate, 'aria-expanded': expanded };
    const compactProminent = Boolean(note.href) && !featured && !alone && Boolean(note.prominent);
    return (
        <Card
            {...cardProps}
            className={`flex h-full w-full flex-col rounded-xl bg-surface-raised ${compactProminent ? 'p-3' : 'p-4'} transition-colors duration-150 hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${centred ? 'items-center justify-center text-center' : 'text-left'}`}
            aria-label={`${title} – ${cta}`}
        >
            {/* Keep the featured visual bounded so the card's title, copy and CTA
                fit on screen instead of stretching into dead space. */}
            {featured && NoteVisual && (
                <div className="mb-3 flex min-h-0 max-h-[12.5rem] w-full shrink-0 flex-col overflow-hidden rounded-lg bg-surface">
                    <NoteVisual colors={colors} t={t} language={language} />
                </div>
            )}
            {centred ? (
                <>
                    {/* The cup sits on the cover's bottom edge, a little tilted; below it on a phone, where it would hide the cover's line of text. */}
                    <span className={`relative ${compactProminent ? 'mb-1.5 h-10 w-10' : 'mb-2 h-14 w-14'} inline-flex ${featured && NoteVisual ? 'sm:-mt-10 ' : ''}-rotate-6 items-center justify-center rounded-full bg-primary text-on-primary ring-4 ring-surface-raised`} aria-hidden="true">
                        <NoteIcon className={compactProminent ? 'h-5 w-5' : 'h-7 w-7'} />
                    </span>
                    <h3 className={`mb-1 font-bold text-fg ${compactProminent ? 'text-base' : 'text-xl'}`}>{title}</h3>
                    <p className={`max-w-xl text-muted ${compactProminent ? 'text-xs' : 'text-sm'}`}>{description}</p>
                    <span className={`btn btn-primary ${compactProminent ? 'btn-sm mt-2.5' : 'mt-4'}`}>
                        <HeartIcon className="h-4 w-4" />
                        {cta}
                    </span>
                </>
            ) : (
                <>
                    <div className="mb-1 flex items-center gap-2">
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary" aria-hidden="true">
                            <NoteIcon className="h-4 w-4" />
                        </span>
                        <h3 className={`font-bold text-primary${featured ? ' text-lg' : ''}`}>{title}</h3>
                    </div>
                    <p className="text-sm text-fg">{description}</p>
                    <span className="mt-auto inline-flex items-center gap-1 pt-2 text-xs font-semibold text-primary">
                        {cta}
                        <span aria-hidden="true">→</span>
                    </span>
                </>
            )}
        </Card>
    );
}

export function PatchNotesModal({ onClose, colors, isInstallable, isIOS, onInstall, onOpenSearch }) {
    const { t, language } = useTranslation();
    const dialogRef = useModalA11y(onClose);
    const navigate = useNavigate();
    const goTo = useCallback((path) => {
        onClose();
        navigate(path);
    }, [navigate, onClose]);

    // Which release is on screen comes from the ledger in constants/patchNotes.js;
    // the icons and illustrations are resolved here so that file stays data-only.
    const [historyOpen, setHistoryOpen] = useState(false);
    const notes = CURRENT_RELEASE.notes.map((note) => ({
        ...note,
        Icon: NOTE_ICONS[note.icon] || PokeballIcon,
        Visual: NOTE_VISUALS[note.visual],
        title: t(note.title),
        description: t(note.description),
        cta: t(note.cta),
    }));
    const featuredNote = notes.find((note) => note.featured) || notes[0];
    const sideNotes = notes.filter((note) => note !== featuredNote);
    // A note either goes somewhere or opens the history below it.
    const activate = (note) => (note.expandsHistory
        ? () => setHistoryOpen(true)
        : note.action === 'search'
            ? () => { onClose(); onOpenSearch?.(); }
            : () => goTo(note.path));
    const cardProps = (note) => ({
        note,
        onActivate: activate(note),
        expanded: note.expandsHistory ? historyOpen : undefined,
        colors,
        t,
        language,
    });

    return (
        <div className="modal-scrim" onClick={onClose} role="presentation">
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="patch-notes-title"
                tabIndex={-1}
                className="modal-panel modal-panel--2xl"
                style={{ '--scrollbar-track-color': colors.card, '--scrollbar-thumb-color': colors.primary, '--scrollbar-thumb-border-color': colors.card }}
                onClick={(event) => event.stopPropagation()}
            >
                <button onClick={onClose} type="button" aria-label={t('patchNotes.closeLabel')} className="absolute top-4 right-4 text-muted hover:text-fg transition-colors z-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg p-1">
                    <CloseIcon />
                </button>

                <div className="shrink-0 border-b border-surface-raised px-5 pb-4 pt-5 text-center">
                    <div className="flex items-center justify-center gap-4 mb-2">
                        <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-primary">
                            <FlowerIcon />
                        </div>
                        <h2 id="patch-notes-title" className="text-2xl font-extrabold tracking-tight text-fg md:text-3xl">
                            {t('patchNotes.whatsNew')}
                        </h2>
                    </div>
                    <p className="mt-1 text-sm text-muted">
                        {t('patchNotes.releaseLine', { version: PATCH_NOTES_VERSION, month: formatReleaseMonth(CURRENT_RELEASE.month, language) })}
                    </p>
                </div>

                {CURRENT_RELEASE.thanks !== false && (
                    <div className="shrink-0 px-5 pt-4">
                        {CURRENT_RELEASE.mascotApology ? (
                            <MascotApologyBanner message={t(CURRENT_RELEASE.thanks || 'patchNotes.thanksBody')} t={t} />
                        ) : (
                            <div className="flex items-start gap-3 rounded-xl bg-surface-raised p-3">
                                <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary" aria-hidden="true">
                                    <HeartIcon className="w-4 h-4" />
                                </span>
                                <p className="text-sm text-fg">{t(CURRENT_RELEASE.thanks || 'patchNotes.thanksBody')}</p>
                            </div>
                        )}
                    </div>
                )}

                <div className="space-y-4 px-5 py-4 overflow-y-auto custom-scrollbar flex-1 min-h-0">
                    {/* Side by side from md up: the featured note on the left, the
                        others stacked at equal height on the right, both columns
                        the same height. One column on a phone, featured first. */}
                    <div className={`grid grid-cols-1 gap-3${sideNotes.length > 0 ? ' md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]' : ''}`}>
                        <NoteCard {...cardProps(featuredNote)} featured />
                        {sideNotes.length > 0 && (
                            <div className="flex flex-col gap-3">
                                {sideNotes.map((note) => <NoteCard key={note.key} {...cardProps(note)} alone={sideNotes.length === 1} />)}
                            </div>
                        )}
                    </div>

                    {/* Past releases. Collapsed by default so the modal still leads
                        with what's new, but reachable whenever someone wants to
                        catch up on what they missed. */}
                    <section className="rounded-xl bg-surface-raised p-4">
                        <button
                            type="button"
                            onClick={() => setHistoryOpen((open) => !open)}
                            aria-expanded={historyOpen}
                            aria-controls="patch-notes-history"
                            className="flex w-full items-center justify-between gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
                        >
                            <span className="text-sm font-bold text-fg">{t('patchNotes.historySectionTitle')}</span>
                            <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                                {historyOpen ? t('patchNotes.historyHide') : t('patchNotes.historyShow', { count: PAST_RELEASES.length })}
                                <ChevronDownIcon className={`h-4 w-4 transition-transform duration-150 ${historyOpen ? '' : '-rotate-90'}`} />
                            </span>
                        </button>

                        {historyOpen && (
                            <ol id="patch-notes-history" className="mt-3 space-y-3">
                                {PAST_RELEASES.map((release) => (
                                    <li key={release.version} className="rounded-lg bg-surface p-3">
                                        <div className="flex items-baseline justify-between gap-3">
                                            <span className="font-mono text-xs font-bold tabular-nums text-fg">{release.version}</span>
                                            <span className="text-2xs text-muted">{formatReleaseMonth(release.month, language)}</span>
                                        </div>
                                        <ul className="mt-1.5 space-y-1">
                                            {release.notes.map((note) => (
                                                <li key={note.key} className="flex items-baseline gap-2 text-xs text-fg">
                                                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                                                    <span>{t(note.title)}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </section>
                </div>

                <div className="shrink-0 border-t border-surface-raised px-5 pb-5 pt-4">
                    {(isInstallable || isIOS) && (
                        <div className="mb-4 flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/10 p-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
                                <DownloadIcon className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0 text-left">
                                <p className="text-sm font-bold text-fg">{t('patchNotes.addToHome')}</p>
                                <p className="text-xs text-muted">
                                    {isIOS
                                        ? t('patchNotes.iosInstallHint')
                                        : t('patchNotes.installHint')}
                                </p>
                            </div>
                            {isInstallable && (
                                <button
                                    type="button"
                                    onClick={onInstall}
                                    className="btn btn-secondary btn-sm shrink-0"
                                >
                                    {t('patchNotes.installBtn')}
                                </button>
                            )}
                        </div>
                    )}
                    <div className="text-center">
                        <button
                            type="button"
                            onClick={onClose}
                            className={`btn btn-lg ${featuredNote.href || (sideNotes.length === 1 && sideNotes[0].href) ? 'btn-secondary' : 'btn-primary'}`}
                        >
                            {t('patchNotes.gotIt')}
                        </button>
                        <p className="mt-3 text-xs text-muted">
                            {t('patchNotes.madeBy')}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
