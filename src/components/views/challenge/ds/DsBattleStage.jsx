import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useBattleCommands } from '../../../../hooks/useBattleCommands';
import { useDoublesTurn } from '../../../../hooks/useDoublesTurn';
import { useBattleDex } from '../../../../hooks/useBattleDex';
import { useBattlePlayback } from '../../../../hooks/useBattlePlayback';
import { useHoldToRush } from '../../../../hooks/useHoldToRush';
import { useConsoleInput } from '../../../../hooks/useConsoleInput';
import { useConsoleLayout } from '../../../../hooks/useConsoleLayout';
import { useSheetSources } from '../../../../hooks/useSheetSources';
import { useTranslation } from '../../../../hooks/useTranslation';
import { confirmAction } from '../../../../store/useConfirmStore';
import { readMyRequest } from '../../../../utils/battleProtocol';
import { readBattleField } from '../../../../utils/battleState';
import { eventText } from '../../../../utils/challengeText';
import { play, soundFor } from '../../../../utils/challengeSfx';
import { setPinch, startMusic, stopMusic } from '../../../../utils/battleMusic';
import { settledRequest, sheetFromRequest, shownConditions, withShown } from '../../../../utils/challengeSheet';
import { battleBeat, battleMood } from '../../../../utils/mascot/assistant';
import { championRoster, faintedSpecies, myRoster, railTeams, switchCounts } from '../../../../utils/challengeView';
import { Mascot } from '../../../Mascot';
import { DsBattleScene } from './DsBattleScene';
import { DsHud, DsTouchMenu } from './DsBwCommands';
import { DsConsole } from './DsConsole';
import { ChallengeTeamsRail } from '../ChallengeTeamsRail';

// A double battle's scene and target picker, with their CSS: their own chunk,
// so a single battle (every Champion Challenge today) never downloads them.
// A double battle's own pieces load with the first doubles field; the target
// picker is fetched then too, so the first aim never opens on an empty screen.
const loadDoublesScene = () => import('./doubles/DsBattleSceneDoubles');
const loadTargetPicker = () => import('./doubles/DsTargetPicker');
const DsBattleSceneDoubles = lazy(loadDoublesScene);
const DsTargetPicker = lazy(loadTargetPicker);

const moveKey = (name) => String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const clockNow = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/** The BW touch screen's clock, a minute at a time. */
const useClock = () => {
    const [clock, setClock] = useState(clockNow);
    useEffect(() => {
        const timer = setInterval(() => setClock(clockNow()), 30_000);
        return () => clearInterval(timer);
    }, []);
    return clock;
};

/**
 * One battle, from its first line to its last (keyed by run id, so a new run
 * starts a fresh playback), in the style of Pokémon Black & White — against
 * Cynthia, or, with `rival`, against a friend (`views/battle/PvpBattleStage`).
 *
 * The log arrives a turn at a time; `useBattlePlayback` plays it moment by
 * moment and this draws each moment — the scene as of that line, its text, its
 * animation. The menu answers only when the playback has caught up and the sim
 * is waiting for you. A tap on the message, or A, moves to the next moment.
 *
 * Two layouts (`useConsoleLayout`): on a desktop one screen holds the field and
 * the HUD strip; on a phone the field is the top screen and the BW touch menu
 * the bottom one. Beside a desktop's screen, `rails` (`{mode, end}`) adds both
 * teams as the playback has drawn them, and the parent's ranking.
 *
 * `rival` (a friend battle) swaps in what differs from the challenge: who the
 * opponent is (`foeSimName`, the name `|win|` uses; `foeSprite`), their team as
 * the log reveals it (`foeRoster`) instead of the day's lineup, the waiting line
 * and the labels. `music` names the loop that plays (`battleMusic`).
 * `championSprite` is the champion on the far platform (`challengeArt.championArt`).
 */
export function DsBattleStage({
    run, lineup, events, eventsBase, pending, championName, playIntro,
    fast, reducedMotion, bar, rails = null, onChoose, onForfeit, onFinished,
    rival = null, music = 'champion', overlay = null, championSprite = null,
}) {
    const { t } = useTranslation();
    const dex = useBattleDex();
    const { items } = useSheetSources();
    const layout = useConsoleLayout();
    const clock = useClock();
    const lines = run.lines;

    const dialogue = useMemo(
        () => events.map((e) => ({ key: e.key, params: e.params || {}, lineIndex: eventsBase + e.at })),
        [events, eventsBase],
    );
    const intro = useMemo(() => (playIntro ? [{ type: 'intro', lineIndex: -1 }] : []), [playIntro]);
    // A finger held on the battle plays it 3× (a tap still moves one line on).
    const playingRef = useRef(false);
    const { held, bind: holdBind } = useHoldToRush(playingRef);
    const { current, shown, playing, skip } = useBattlePlayback(lines, { dialogue, intro, fast, reducedMotion, rush: held });
    playingRef.current = playing;
    const rush = held && playing;

    // The tap is answered at once (the commands close in the same frame, the
    // store holds the choice): "You chose Earthquake". Past the Doherty limit
    // (400 ms) the wait is said out loud, with a thin line moving under it.
    const [slowFor, setSlowFor] = useState(null);
    useEffect(() => {
        if (!pending) return undefined;
        const timer = window.setTimeout(() => setSlowFor(pending), 400);
        return () => window.clearTimeout(timer);
    }, [pending]);
    const slowWait = Boolean(pending) && slowFor === pending;

    const visible = useMemo(() => lines.slice(0, shown), [lines, shown]);
    const foeName = rival?.foeSimName || championName;
    useEffect(() => {
        // The loop gives way to the result's jingle.
        if (current?.type === 'end') stopMusic({ fade: 0.25 });
        play(soundFor(current, { championName: foeName }));
    }, [current, foeName]);
    const field = useMemo(() => readBattleField(visible), [visible]);
    const request = useMemo(() => readMyRequest(lines), [lines]);
    const mine = useMemo(() => myRoster(lines), [lines]);
    const myFainted = useMemo(() => faintedSpecies(visible, 'p1'), [visible]);
    const myBalls = useMemo(() => mine.map((m) => ({ ...m, fainted: myFainted.has(m.species) })), [mine, myFainted]);
    const foeRosterOf = rival?.foeRoster;
    const foeBalls = useMemo(
        () => (foeRosterOf ? foeRosterOf(visible) : championRoster(visible, lineup)),
        [visible, lineup, foeRosterOf],
    );
    const switchKeys = useMemo(() => switchCounts(visible), [visible]);
    // Your team's sheet as the playback has drawn it — never ahead of the field.
    const sheet = useMemo(
        () => withShown(sheetFromRequest(settledRequest(lines, shown), { dex, items }), shownConditions(visible, 'p1')),
        [lines, shown, visible, dex, items],
    );
    const turn = useMemo(() => {
        for (let i = visible.length - 1; i >= 0; i -= 1) {
            if (visible[i].startsWith('|turn|')) return Number(visible[i].slice(6)) || 0;
        }
        return 0;
    }, [visible]);

    const moveMeta = useCallback((name) => {
        // battle-dex.json move fields: name, type, category, power, accuracy, pp, desc.
        const entry = dex?.moves?.[moveKey(name)];
        return entry ? { type: entry[1], category: entry[2], power: entry[3], accuracy: entry[4], desc: entry[6] } : null;
    }, [dex]);

    // The Pokémon in front of your moves: what each one would do to it (the
    // HUD's "Super eficaz ×2", utils/moveMatchup.js). Its types from the dex,
    // a Tera type from the field; nothing while the slot is empty.
    // Doubles: the first foe still standing.
    const foeActive = [field.theirs?.slots?.a, field.theirs?.slots?.b].find((mon) => mon && !mon.fainted) || field.theirs?.active;
    const foeSpecies = foeActive && !foeActive.fainted ? foeActive.species : null;
    const foeTera = foeActive?.teraType || null;
    const target = useMemo(() => {
        if (!foeSpecies || !dex?.species) return null;
        const entry = dex.species[moveKey(foeSpecies)] || dex.species[moveKey(foeSpecies.split('-')[0])];
        return entry ? { name: foeSpecies, types: entry[1] || [], abilities: entry[3] || [], teraType: foeTera } : null;
    }, [dex, foeSpecies, foeTera]);
    // Any Pokémon on the field as `moveMatchup` reads it — the target picker's foes.
    const targetOf = useCallback((mon) => {
        const entry = dex?.species?.[moveKey(mon?.species)] || dex?.species?.[moveKey(String(mon?.species || '').split('-')[0])];
        return entry ? { name: mon.species, types: entry[1] || [], abilities: entry[3] || [], teraType: mon.teraType || null } : null;
    }, [dex]);
    // A revealed member's types, for her team's sheet.
    const typesOf = useCallback((species) => {
        const entry = dex?.species?.[moveKey(species)] || dex?.species?.[moveKey(String(species).split('-')[0])];
        return entry?.[1] || [];
    }, [dex]);

    const ended = run.status !== 'active';
    const yourTurn = !playing && !pending && !ended && (request.kind === 'move' || request.kind === 'switch');
    // A double battle's turn, one position at a time (a single one passes through).
    const turnBuilder = useDoublesTurn({ request, field, enabled: yourTurn, onChoose });
    const doubles = turnBuilder.doubles || field.doubles;
    useEffect(() => {
        if (doubles) loadTargetPicker();
    }, [doubles]);

    // Text: the moment's line; a silent moment keeps the last one up.
    const lastText = useRef({ text: '', speaker: null });
    let said = null;
    if (current) said = eventText(current, { t, mySide: 'p1', championName, foeSimName: rival?.foeSimName, rival: Boolean(rival) });
    if (said?.text) lastText.current = said;
    else if (!playing && pending) {
        lastText.current = slowWait || !pending.label
            ? { text: rival?.pendingText || t('challenge.text.thinking', { name: championName }), speaker: null }
            : { text: t('challenge.battle.chose', { label: pending.label }), speaker: null };
    }
    else if (!playing && !ended && turnBuilder.request?.kind === 'switch' && !turnBuilder.request.reviving
        && (turnBuilder.request.species || field.mine?.active?.species)) {
        // A forced switch asks for the one coming in, not what the fainted one will do.
        lastText.current = { text: t('challenge.text.sendIn', { species: turnBuilder.request.species || field.mine.active.species }), speaker: null };
    }
    else if (!playing && !ended && turnBuilder.aiming) {
        lastText.current = {
            text: t('challenge.doubles.aimText', { species: turnBuilder.request?.species || '', move: turnBuilder.aiming.move?.name || turnBuilder.aiming.label || '' }),
            speaker: null,
        };
    }
    else if (!playing && !ended && turnBuilder.doubles && turnBuilder.request?.species) {
        lastText.current = { text: t('challenge.text.prompt', { species: turnBuilder.request.species }), speaker: null };
    }
    else if (!playing && !ended && field.mine?.active) lastText.current = { text: t('challenge.text.prompt', { species: field.mine.active.species }), speaker: null };

    // The easy days' KO hints answer the request on screen, and only that one.
    const hints = yourTurn ? run.hints || null : null;

    // The music: from the start to the battle's last line (the `end` moment
    // stops it, above) — for a battle being played or replayed, never for one
    // that was already over when it opened.
    const silentAtOpen = useRef(ended && !playIntro);
    useEffect(() => {
        if (!music || silentAtOpen.current) return undefined;
        startMusic(music);
        return () => stopMusic({ fade: 0.5 });
    }, [music]);
    const myHpPct = field.mine?.active && !field.mine.active.fainted ? field.mine.active.hp?.pct ?? 100 : 100;
    useEffect(() => {
        setPinch(myHpPct <= 25);
        return () => setPinch(false);
    }, [myHpPct]);

    // The run is over and every moment has played: hand over to the result.
    const finished = useRef(false);
    useEffect(() => {
        if (ended && !playing && !finished.current) {
            finished.current = true;
            const timer = setTimeout(onFinished, reducedMotion ? 200 : 900);
            return () => clearTimeout(timer);
        }
        return undefined;
    }, [ended, playing, onFinished, reducedMotion]);

    const forfeit = useCallback(async () => {
        const ok = await confirmAction(rival?.forfeitCopy || {
            title: t('challenge.battle.forfeitTitle'),
            message: run.practice ? t('challenge.battle.forfeitPracticeMessage') : t('challenge.battle.forfeitMessage'),
            confirmText: t('challenge.battle.forfeitConfirm'),
        });
        if (ok) onForfeit();
    }, [onForfeit, run.practice, rival?.forfeitCopy, t]);

    const commandInput = useRef(null);
    const gestureRef = useRef({ event: null, n: 0 });
    // The sheet's members out on the field, in field order (two in doubles).
    const outIndexes = sheet.map((member, index) => (member.active ? index : null)).filter((index) => index != null);
    const cmd = useBattleCommands({
        request: turnBuilder.request,
        enabled: yourTurn && !turnBuilder.sent && !turnBuilder.aiming,
        onChoose: turnBuilder.choose,
        onForfeit: forfeit,
        switchLabel: (name, reviving) => t(reviving ? 'challenge.battle.reviveLabel' : 'challenge.battle.switchLabel', { name }),
        inputRef: commandInput,
        activeIndex: Math.max(0, outIndexes[Math.max(0, turnBuilder.index)] ?? outIndexes[0] ?? 0),
        startView: turnBuilder.doubles && turnBuilder.index > 0 ? 'moves' : 'main',
    });
    useConsoleInput({
        onAction: (action) => {
            if (playing) {
                if (action === 'a') skip();
                return;
            }
            if (!yourTurn) return;
            if (turnBuilder.onAimAction(action)) return;
            // B on the second position's menu takes the first one's pick back.
            if (action === 'b' && cmd.view === 'main' && turnBuilder.canUndo) {
                turnBuilder.undo();
                return;
            }
            commandInput.current?.onAction?.(action);
        },
    });
    // Doubles: which position is choosing, and the way back to the one before.
    const slot = turnBuilder.doubles && turnBuilder.index >= 0 ? {
        n: turnBuilder.index + 1,
        species: turnBuilder.request?.species || null,
        onUndo: turnBuilder.canUndo ? turnBuilder.undo : null,
    } : null;
    const picker = turnBuilder.aiming && (
        <Suspense fallback={null}>
            <DsTargetPicker
                aiming={turnBuilder.aiming}
                field={field}
                onAim={turnBuilder.aim}
                onCancel={turnBuilder.cancelAim}
                moveMeta={moveMeta}
                targetOf={targetOf}
                variant={layout === 'single' ? 'hud' : 'touch'}
            />
        </Suspense>
    );

    const message = {
        text: lastText.current.text,
        speaker: lastText.current.speaker,
        showArrow: playing,
        onAdvance: playing ? skip : undefined,
        instant: rush,
        waiting: !playing && slowWait,
    };
    // His face beside the message: the moment's readout (`battleMood`), never a second voice.
    const mood = battleMood(current, { hpPct: myHpPct, yourTurn, waiting: !playing && pending, ended, won: run.status === 'won' });
    // ...and his gesture (2026-11-11, `battleBeat`): a knock-out, a big hit, the
    // trainer's gimmick, the end — once per event, the rest of the time the face alone.
    if (current && current !== gestureRef.current.event) gestureRef.current = { event: current, n: gestureRef.current.n + 1 };
    const gesture = battleBeat(current, { won: run.status === 'won' });
    const mascot = (
        <span className="hud-mascot" aria-hidden="true">
            <Mascot size="fill" framing="head" mood={mood} play={gesture || undefined} playKey={gestureRef.current.n} interactive seasonal={false} />
        </span>
    );
    const sceneProps = {
        field,
        current,
        ...message,
        foeBalls,
        myBalls,
        switchKeys,
        moveMeta,
        championName,
        foeSprite: rival?.foeSprite || championSprite,
        foeName,
        reducedMotion,
        messageMode: layout === 'single' ? 'none' : 'band',
        mascot,
        holdBind,
        rush,
    };
    const scene = doubles ? (
        // Until its chunk lands, the single scene stands in (the first of each side).
        <Suspense fallback={<DsBattleScene {...sceneProps} />}>
            <DsBattleSceneDoubles {...sceneProps} aiming={turnBuilder.aiming} onAim={turnBuilder.aim} />
        </Suspense>
    ) : (
        <DsBattleScene {...sceneProps} />
    );
    const labels = rival?.labels;

    if (layout === 'single') {
        const teams = rails && railTeams(lines, lineup, visible, foeRosterOf);
        return (
            <DsConsole
                layout="single"
                label={t('challenge.battle.fieldLabel', { name: championName })}
                bar={bar}
                rails={rails && {
                    ...rails,
                    start: (
                        <ChallengeTeamsRail
                            title={t('challenge.rail.yourTeam')}
                            mine={teams.mine}
                            foe={teams.foe}
                            championName={championName}
                            foeTitle={labels?.foeTitle}
                            // Both out in a double battle (battleState `slots`).
                            active={{
                                mine: [field.mine?.slots?.a?.species ?? field.mine?.active?.species, field.mine?.slots?.b?.species].filter(Boolean),
                                foe: [field.theirs?.slots?.a?.species ?? field.theirs?.active?.species, field.theirs?.slots?.b?.species].filter(Boolean),
                            }}
                        />
                    ),
                }}
                screen={(
                    <div className="bw-stage">
                        {scene}
                        <DsHud
                            cmd={cmd}
                            request={turnBuilder.request}
                            enabled={yourTurn && !turnBuilder.sent}
                            moveMeta={moveMeta}
                            target={target}
                            typesOf={typesOf}
                            message={message}
                            foeBalls={foeBalls}
                            sheet={sheet}
                            championName={championName}
                            labels={labels}
                            reducedMotion={reducedMotion}
                            mascot={mascot}
                            hints={hints}
                            slot={slot}
                            picker={picker}
                        />
                        {overlay}
                    </div>
                )}
            />
        );
    }

    return (
        <DsConsole
            label={t('challenge.battle.fieldLabel', { name: championName })}
            bar={bar}
            top={scene}
            bottom={overlay || picker || (
                <DsTouchMenu
                    cmd={cmd}
                    request={turnBuilder.request}
                    enabled={yourTurn && !turnBuilder.sent}
                    moveMeta={moveMeta}
                    target={target}
                    typesOf={typesOf}
                    myBalls={myBalls}
                    foeBalls={foeBalls}
                    sheet={sheet}
                    championName={championName}
                    labels={labels}
                    clock={clock}
                    turn={turn}
                    hints={hints}
                    slot={slot}
                />
            )}
            controls={false}
            onAction={() => {}}
            onRelease={() => {}}
        />
    );
}
