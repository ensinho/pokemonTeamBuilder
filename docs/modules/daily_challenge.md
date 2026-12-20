# Champion Challenge (daily battle vs a Champion AI — Cynthia, Blue, Steven)

> The system as built. The *why* and the full design are in the plans:
> [product](../plans/daily-champion-challenge.md) ·
> [technical spec](../plans/daily-champion-challenge-tech.md) ·
> [battle AI](../plans/daily-champion-challenge-ai.md) ·
> [prediction models](../plans/daily-champion-challenge-ml.md).
>
> **Status (2026-10-15):** F1–F5 built and verified in the browser, uncommitted:
> the `/challenge` route as a DS console (walk to Cynthia, her dialogue, the
> Time do dia featured, an animated battle, result, practice), the Home card,
> search, OG, guide, patch notes 1.16.0, account deletion. M1 accepted at
> log-loss 0.501 (Enzo, 2026-10-15). F3 finished the same day: the win-chance
> report, the Pokétch dossier, WebAudio sound. Next: F6 (ranking, share card, push).

## Steven and the Mega of the day (2026-12-19)

Enzo asked for a champion "com a mesma lógica, porém o sexto pokémon tem que ser um aleatório MEGA… difícil e bem desafiador, mas não tanto", and chose Steven. The plan, with the reasons for each decision, is `docs/plans/battle-season-steven-doubles.md`.

- **Room:** Steven stands at the back of the room on its axis. In `arenaMap` he is the letter `V` and takes two tiles: `championTiles` returns `span`/`cx`, and `encounterTile(map, id, from)` picks the nearer tile.
- **Team:** five regulars (Skarmory, Claydol, Aggron, Cradily, Armaldo — his team in RS, Emerald and ORAS), one of four occasionals (Excadrill, Archeops, Carbink, Aerodactyl), the wildcard, and **the Mega of the day** as his sixth. `STEVEN_POOL`'s comment lists every source and every calibration step.
- **The Mega of the day** (`megaSets.js`, `megaPool.js`, `rotation.dayMegaFor`):
  - The fair band holds 64 Megas: BST ≤ 640, none Restricted, Mythical or Sub-Legendary, none Uber/AG/CAP in National Dex. The Z-A Megas are kept.
  - Each Mega has one curated set, real and legal for its species (`megaPool.test.js`). No set carries a pivot or self-KO move: the ace never leaves on its own.
  - The band splits into disjoint tiers tied to weekdays:
    - Mon/Tue, BST ≤ 590: 29 Megas.
    - Wed/Thu, 591–610: 12.
    - Fri/Sat, 611–640 plus Mawile and Medicham: 22.
    - **Sunday is always Mega Metagross**, with Steven's ORAS set.
  - Each tier is dealt in shuffled cycles:
    - the same Mega never comes back within 7 days;
    - never beside its own base form;
    - every Mega is used.
  - Golisopod-Mega is excluded: Emergency Exit is a pivot the AI can't control.
  - The Mega carries a full spread for its nature (`spreadOf`). The regulars keep the even 84s.
- **Public before the battle** (Enzo's decision):
  - The day doc carries `mega` (`publicMega`: forme, species, dexNum, types, stone, ability; never the set).
  - So do `state.champions[].mega` and `state.day.mega` (the `state` action whitelists the day's fields: a new public field goes on that list too). Steven's lineup entry carries `mega`.
  - The client shows the Mega in these places:
    - beside Steven in the room (`DsArena` `megas`);
    - in his greeting (`challenge.champions.steven.arena.mega`);
    - in all three dossiers — the Pokétch, the desktop rail (`ChallengeTeamsRail`) and the battle's BW sheet (`DossierGrid`) — drawn as `mon.mega || mon.species`, named with `megaDisplayName`, edged in `--ds-flare-mega` (`is-mega`, never a "???"). A dossier rule changes in the three at once;
    - in battle, once it Mega Evolves its HP lives under the Mega's name (`sideHp` follows `detailschange`), so `railTeams` reads `mon.mega` before `mon.species`;
    - on Home, where the hero's ace and the sixth mini are the Mega's own sprite, resolved from `mega-stones.json` by its stone, never a silhouette.
- **The sim trap:** after `-mega`, `mon.species.name` **and** `mon.baseSpecies.name` both become `Metagross-Mega`; only `species.baseSpecies` stays `Metagross`. Every "is this the ace?" check goes through `ai/ace.js` `isAce`, never a name comparison. The AI is at `AI_VERSION` 1.0.2.
- **Dialogue:** `challenge.{id}.mega` is said on p2's `-mega` line with `{species, stone}`. The ace line matches the base form, so `Charizard-Mega-X` dragged back in still counts as the ace.
- **Calibration** (`npm run ai:arena -- --champion steven`, 800 games a day over four date windows, Cynthia measured on the same days):

  | Days | Steven | Cynthia |
  |---|---|---|
  | Mon/Tue | 49.4% | 42.5% |
  | Wed/Thu | 57.8% | 58.9% |
  | Fri/Sat | 69.3% | 71.7% |
  | Sun | 72.5% | 89.7% |

  - Every day falls inside Cynthia's targets.
  - Steven's regulars are a weaker line than hers, so on Wed–Sat he plays a step sharper: `ai/profiles.js` `CHAMPION_PROFILES`, merged by `profileFor(key, championId)`. Cynthia and Blue get the shared profile object itself.
  - Rejected levers, all measured: type-boosting stones, Leftovers and Shell Bell on Emerald; lookahead on Emerald; four Stealth Rock setters on Sunday.
- **Record and badges:**
  - `challengeRecord.js` keeps the "both" facts to **Cynthia and Blue by name** (`PAIR`). Coroa Dupla, Rival à Altura and the Grand Slam keep their meaning, and past days stay counted.
  - `tripleWonDays` counts the days all three fell.
  - New badges: **Pedra-Chave** (beat Steven) and **Coroa Tripla** (all three in one day). They reach the result screen through `challengeBadgesEarned`.
- **Art** (credits, Enzo 2026-12-19):
  - The room sheet `steven-overworld.png` is built from **kimmylube**'s "Steven Hair" walking frames, in Cynthia's sheet layout.
  - The battle pose `steven-battle.png` is **StarsOverCotesa**'s "Steven Stone Re-Sprite".
  - **aveontrainer**'s overworld sheet and **JetFiremaster**'s ORAS portrait are kept in `assets-src/challenge/steven/`.

## Champions in doubles (2026-12-19, F4)

Every champion is also played **two on two** (Enzo, 2026-12-19: "cada campeão em dupla, porém devemos manter ranking visualmente organizado"). Opened with the friend battles' doubles: `canChallengeInDoubles` (`utils/battle.js`, `DOUBLES_FOR_EVERYONE`) shows the format to the admin and the dev friends first — one flag opens both. The server takes `gameType` from anyone; the gate is the rollout, not a rule.

- **Format:** `DOUBLES_FORMAT` (`constants.js`) — `gen9doublesubers` with the singles format's rules, Multi Mega Mod included (a free team may hold several stones; the friend battles keep one Mega a battle). No team preview: her **same six of the day, in the same order** — slots 1 and 2 lead, the ace (Steven's Mega) last.
- **The Time do dia de dupla:** `dailyTeamFor(day, champion, 'doubles')` draws from `gen9randomdoublesbattle` (doubles sets: Follow Me, Protect, Fake Out…), the same six for everyone, cached apart (`:d`). The day doc carries it as `doublesTeam`; `state` draws it for a day written before.
- **Runs:** `{uid}_{day}{_champ}{_free}_d` (`officialRunId(…, gameType)`), `gameType: 'doubles'` on the run, `aiVersion: DOUBLES_AI_VERSION`. Four officials a champion a day; **one battle at a time** across all four (`start` reads them all). `state` shows a battle in progress of either type first and says which (`gameType`), and sends `officialsByGameType`; the picker's switch reads it, so changing format fetches nothing.
- **Grammar:** a doubles run takes `DOUBLES_CHOICE_PATTERN` only (`move 1 2, switch 4`, `pass`, targets `-2…2`), a singles run `CHOICE_PATTERN` only; a newline never passes either.
- **Boards:** `challengeRanks/{day}{_champ}_doubles` and `week-…{_champ}_doubles` — today's readers (Home, Centro, recap, notes) never see them. `state.ranksByChampion[id].doubles` rides beside the singles boards. Stats and streak are **shared**: a day counts once per champion whatever was played (as the two boards already did).
- **Not in doubles (yet):** KO hints (they read one Pokémon a side), the anonymous training rows (singles features — so the privacy line is hidden on the doubles picker), the Pokégear "passed you" note (it names no format). **The curve** is the doubles win model's (F5, below); the M1 model reads one Pokémon a side.
- **The AI** (`api/_lib/ai/doubles/`, `decide` hands it any request with two positions): each position's actions scored with the singles estimator, then every pair (focus fire, overkill, spread ×0.75, a partner hit, Protect under fire, Fake Out, Helping Hand, Follow Me, Tailwind, Trick Room, screens), `pick` at doubles' own temperatures (`DOUBLES_PROFILES`), and the pick checked against the sim on a clone — a refused pair is never sent. No lookahead. ~8 ms a decision (p95 ≤ 17 ms). The fuzz (`doubles/index.test.js`) plays a week × every champion to the end with zero refusals.
- **Calibration** (`npm run ai:arena -- --doubles --champion <id>`, 100 games a cell, vs the greedy robot; targets a step below singles: dp 30–45, platinum 40–55, rematch 50–65, world ≥ 60):

  | | dp | platinum | rematch | world |
  |---|---|---|---|---|
  | Cynthia | 37.0% | 49.0% | 48.0% | 77.0% |
  | Blue | 29.0% | 49.0% | 59.0% | 71.0% |
  | Steven | 37.0% | 48.0% | 51.0% | 55.0% |

  vs random 85–100%; zero illegal, zero unfinished. Nine cells are on target; three sit a step below. Blue's Monday is his Red & Blue sets (no temperature moved it); Steven's steel line is the weakest in doubles and already picks outright from Thursday; Cynthia's rematch is 2 points under its band, inside the ±10-point noise of 100 games. All three are "better easy than unfair". The lever is a doubles lookahead scored by the doubles win model (F5 below) — not built: it means re-calibrating all twelve cells.
- **Client:** the picker's **Simples | Dupla** (`DsTeamPicker` `gameType`/`onGameType`, ◀ ▶ on the console; the second pip steps out) swaps the Time do dia below in the same frame and the A button says "Dupla contra Steven". Remembered per champion in `ptb:challenge:gameType` (a trainer key). The VS card wears a Dupla badge. The battle is the friend battles' doubles stage (`DsBattleSceneDoubles`, per-slot picks, the target picker) — nothing challenge-specific.
- **The ranking's card** (`RankingCard` in `ChallengeRanking.jsx`, `rankingCard` in `utils/challengeView.js`): Simples and Dupla down the side, Do dia · Seu time · Semana across; one cell = one list, so the card is the only filter (it replaces the board tabs once doubles is open or on a board). A cell shows your place on the one gold pill, ✗ for a loss, ▶ for a battle in progress, a dot when open, and how many played. `rankingStart` / `boardAfterSwitch` take the game type.
- **Verify:** `npx vitest run api/challenge-doubles.test.js api/_lib/ai/doubles src/utils/challengeView.test.js src/store/useChampionChallengeStore.test.js`.

### The doubles win model (2026-12-19, F5)

The plan's "M2 de duplas" — named `winprob-doubles-v1` in code, because `M2` there is the player-move model. A logistic regression like M1, over **eight features that read both positions** (`api/_lib/ai/doubles/features.js`, the one source for data, training and the curve): Pokémon left, HP left (all six and the two on the field), the best hit each live Pokémon has into the other side's field (summed, hers minus theirs), the speed edge over every pair of actives (Trick Room included, via `est.actsFirst`), Tailwind and the screens, boosts and status. Always from her side, with **full information** — it draws only the post-battle chart and feeds her `turned` / `confident` lines (which the HP share almost never reached); the doubles AI does not decide with it.

```bash
npm run ai:dataset -- --doubles --battles 2000   # ~4 min → scratch/ai-data/selfplay-doubles.ndjson
npm run ai:train -- --doubles                    # → api/_lib/ai/models/winprob-doubles-v1.js + report-doubles.md
```

Self-play with `doublesRobotChoice('epsilon')` on both sides, half the real matchup (each champion's six against that day's doubles Time do dia, the three in turn), half random teams; split 70/30 by battle. The bar is the plan's: lower log-loss and Brier than the HP share it replaced, ECE ≤ 0.05 (`ai-train` refuses to write it otherwise; `features.test.js` re-checks the committed metrics). 2,000 battles, 15,693 turn rows, 4,704 on test:

| Predictor (test) | Log-loss ↓ | Brier ↓ | Accuracy | ECE ↓ |
|---|---|---|---|---|
| Coin flip | 0.693 | 0.250 | — | — |
| More Pokémon left | 0.573 | 0.193 | 66.5% | 0.062 |
| HP share (the F4 curve) | 0.579 | 0.197 | 71.2% | 0.117 |
| HP share, calibrated | 0.514 | 0.172 | 73.6% | 0.032 |
| **Doubles win model, 8 features** | **0.464** | **0.155** | **76.4%** | **0.022** |

It also clears M1's absolute bar (log-loss ≤ 0.50). Standardised weights: Pokémon left 1.02, HP left 0.79, HP on the field 0.61, hits into the field 0.58, speed 0.34, boosts 0.19, status 0.14, field −0.04 — the robots never set Tailwind or a screen, so that weight waits for human battles (F6). A point costs ~4 ms (p95 7 ms). `actions.js` `winPoint` keeps the HP share as the fallback: no model, or a model that throws, never costs the player a move.

## Champions (2026-11-05)

Two champions **in one room** (Enzo, 2026-11-05): Cynthia on the left, Blue on the right (`arenaMap` letters `C` / `U`, `CHAMPION_ROOM.champions`, mirrored around the door), each under a name plate — gold with ✓ once beaten today. **The choice is the walk:** arriving in front of one (`DsArena` `onArrive(id)`) loads that champion's day (`selectChampion` resolves with the load) and then plays their lines, or resumes their battle in progress. The plates are buttons ("Go to Blue"), the keyboard's and screen reader's path; the bar has no champion chips. The last one faced is remembered in `ptb:challenge:champion` and in `?champion=blue`, which also deep-links. **Cynthia's documents keep every id they launched with**; any other champion's carry `_{id}` (`runs.js` `championSuffix`), so nothing stored moved.

**Links to one battle (2026-11-12).** `?board=daily|free` opens straight on that board's team picker (a guest gets the gate), `?view=ranking` opens that board's ranking; a battle in progress still wins. Both are read once, after the asked champion's day has loaded, and then dropped from the address (`ChampionChallengeView` placement effect, `DsTeamPicker` `initialBoard`). Build them with `challengeLink()` / `championAction()` (`src/utils/challengeBoards.js`) — the champion is always named. The Home reads both champions' days in `useChallengeSummary` (`champions`: one public day and two runs each) and shows them as 0/2 · 1/2 · 2/2 per champion (`challengeDayPlan`, `components/home/ChampionDay.jsx`).

- **Each has their own day:** lineup, Time do dia (`dailyTeamFor(day, championId)` — Cynthia's seed unchanged, Blue's mixes his id), ranking (`challengeRanks/{day}_blue`), day doc (`challengeDays/{day}_blue`) and record (`challengeStats/{uid}.champions.blue` — the same document, so rules and account deletion are unchanged; `outcome.js` `statsOf` / `withStats`).
- **Blue rotates like Cynthia** (`BLUE_POOL`, sources in its comment; Wikidex checked 2026-11-04): 3 of the frequent six (Pidgeot, Alakazam, Rhydon, Exeggutor, Gyarados, Arcanine; Pidgeot leads most), 1 occasional (Tyranitar, Heracross, Machamp, Aerodactyl), the wildcard, and **an ace that changes by day**: one of his starters (Charizard, Blastoise, Venusaur — `rotation.aceFor`), kept away from the member that starter's team never has (`excludes`: Arcanine / Gyarados / Exeggutor), as in FRLG. The ace reaches the AI as `decide({ aceSpecies })` and the dialogue as `ctx.aceSpecies`. The difficulty keys are shared; Blue's labels are `challenge.champions.blue.difficulty.*` (Red & Blue, Yellow, Rematch, World). His `dp` sets start from gym-leaders.json; the rest is `design`.
- **Blue's AI is Cynthia's engine** — same evaluators, lookahead, M1 model and weekday profiles; his personality (`personality/blue.js`) differs only in the ace, which rotates. Calibrated with `npm run ai:arena -- --champion blue` (80 games each, 2026-11-05) against the greedy robot: dp 37.5% (target 40–55; the game's own Red & Blue sets won 21%, so `dp` trades their filler for one strong move each), platinum 47.5% (50–65), rematch 70.0% (60–75), world 71.3% (≥ 70); vs random 89–100%. Zero illegal choices. Rematch shows 16–23 estimate fallbacks a run (the sim's `getDamage` threw for some set in some state; Cynthia's Rematch shows 0) — harmless, not yet traced.
- **Lines** are `challenge.{championId}.*` (`dialogue.js` `keysFor`); Portuguese copy drops the article before a champion's name ("Desafiar Blue"), and the few gendered lines (greeting, VS tag) have a per-champion key.
- **Wildcard types:** `typesFit` counts only the wildcard's own types — Blue's regulars can already be three Flying-types. Identical for Cynthia (her 400 days of teams diffed byte-for-byte).
- **Art:** `challengeArt.js` `CHAMPION_ART`. Blue's overworld sheet and battle pose are cut from the rip Enzo supplied (`assets-src/challenge/blueSprite.png`, "ripped by ChrisX698") into Cynthia's sheet layout and an 80 × 80 left-facing sprite (Showdown has no Gen 4 Blue).
- **The "next champion" hint:** for a trainer who has beaten this champion (today or ever) and hasn't played the other today — the bottom screen on a phone (`DsChampionHint`), a toast on a desktop, where a card would cover the room; its button walks you there. The result's last button is **Back** to the room. Patch notes 1.21.0 announce it (the donation card stays featured).

**One official per board:** the first battle of the day with the Time do dia (`{uid}_{day}`) and the first with your own team (`{uid}_{day}_free`) are both official — a trainer can stand on both boards, once each. Practice hangs off the board's official (`{officialId}_p{n}`). Only one battle at a time per champion (`officialAlreadyPlayed` while the other board's run is active). A day counts once in the record: a later official can only turn a lost day into a won one (`nextStats`, `brokenStreak`). `state` returns `officials: {daily, free}`, `champions: [{id, name, played, won}]` and `official` (the board on screen). The picker's `practice` is per board.

**Share** posts the result to the forum in one press (the `sharedChallenge` card, now with `champion`); the clipboard / share-sheet text is no longer offered from the result.

## Map

```
api/challenge.js                 the endpoint (8th of 12 functions): ensureDay | start | choose | forfeit,
                                 GET ?ping=1 (loads nothing), GET (self-check incl. one AI decision)
api/_lib/challenge/
  constants.js   FORMAT, LEVEL, ENGINE_VERSION, BANNED_MOVES, CHOICE_PATTERN, CHAMPIONS
  seed.js        hashSeed(...parts) → 4×16-bit sim seed (cyrb128)
  day.js         Brasília day: dayKeyAt, nextResetAt, weekdayOf, isoWeekOf…
  pool.js        Cynthia's, Blue's and Steven's species × {dp, platinum, rematch, world} sets, each with a source
  megaSets.js    the 63 curated Mega sets + Sunday's Mega Metagross (Steven's sixth)
  megaPool.js    tierDayIndex / megaFor / publicMega: the Mega of the day, its cycles and its public face
  rotation.js    championLineupFor / championTeamTextFor / difficultyFor / publicLineup
  dailyTeam.js   the Time do dia (random-battle team at level 50, same for everyone)
  validateTeam.js saved team → packed text or a list of {slot, code}
  engine.js      createMatch / apply / replay / owes / outcome / snapshot (sync @pkmn/sim Battle)
  outcome.js     score, nextStats (streak), effectiveStreak
  dialogue.js    log lines → Cynthia's lines as i18n keys, once each per battle
  runs.js        Firestore paths + the public day document
  actions.js     the four actions, HTTP-free (tested against the fake Firestore)
  errors.js      ChallengeError(status, code, extra)
api/_lib/ai/                     Cynthia's AI — see "AI" below
api/_lib/testing/fakeFirestore.js  in-memory Firestore shared by the endpoint tests
scripts/ai-arena.mjs  ai-dataset.mjs  ai-train.mjs   calibration and the M1 model
scripts/lib/challengeDevApi.mjs  dev-only Vite plugin: /api/challenge on `npm run dev`, in memory
scripts/build-sprite-feet.mjs    public/data/sprite-feet.json (npm run data:sprite-feet; network)
```

### The client (`/challenge`, a lazy route chunk)

```
src/components/views/challenge/ChampionChallengeView.jsx   the stage machine:
    arena ─walk to her─▶ dialogue ─▶ pick | gate ─start─▶ transition (the VS card) ─▶ battle ─▶ result ─▶ practice
src/components/views/challenge/ds/
  DsConsole      two 256×192 screens (--px = width/256), the bar, D-pad/A/B (desktop only)
  DsArena        the room: grid walking (keys, D-pad, tap → BFS path), the "!" and her lines
  DsTextBox      typewriter; first press finishes the line, the second advances
  DsTeamPicker   Time do dia first and chosen by default; "Meus times" one level down
  DsBattleStage  plays the log moment by moment (useBattlePlayback) → DsBattleScene
  DsBattleScene  DPPt field: STAGE geometry, sprites 1:1 standing on their feet row
  DsCommandPanel LUTAR / POKéMON / DESISTIR; moves HGSS style (type, category, PP tone)
  DsPoketch      party silhouettes (#ds-lcd-ink), countdown, counter
  DsVersus       the VS card (you vs Cynthia; friends' battles too) — its own chunk
                 through DsVersusLazy / versusChunk.js, styles in battle-versus.css
src/store/useChampionChallengeStore.js  optimistic `pending`; the `state` action reads and warms
src/utils/  battleTimeline (pure playback reducer) · arenaMap · challengeArt (pixel grids)
            challengeText · challengeView · challengeTeams
src/styles/champion-challenge-ds.css   the design-system exception: --px, --ds-* palette,
                                       DotGothic16 (see the /design-system skill)
```

- **Resuming never replays:** lines already in the log when the screen opens are shown at once; only a battle started on this screen plays its opening.
- **Phones have no D-pad:** two 4:3 screens never leave room above the dock, so the screens are sized to fit by height and touch is the input (tap to walk, tap the text box).
- **Sprites:** Showdown Gen 4 (Gen 5 after #493), 96 × 96 drawn 1:1; the feet row comes from `sprite-feet.json` because the host sends no CORS header.
- **The room's art:** two 4 × 4 RPG-Maker sheets (rows down/left/right/up), drawn as CSS sprites at half their file size through `sheetStyle()` in `challengeArt.js`.
  - Cynthia is fan art by **zedubstep** (DeviantArt), supplied by Enzo: `src/assets/challenge/cynthia-overworld.png`, drawn 2×, 34 × 36 DS px per cell. She turns to face the player (`faceToward`).
  - The protagonist is Hilbert's Black & White overworld sheet, supplied by Enzo on 2026-10-16 (source not recorded): `src/assets/challenge/protagonist-overworld.png`, 64 px cells (32 × 32 DS px), set inside the shared cell by `offset`. The sheet has no ground shadow, so `.ds-actor--player::before` draws one.
- **Desktop rails** (`useRailMode`, `DsConsole rails`, `ChallengeTeamsRail.jsx`, `ChallengeRanking.jsx`):
  - The space a wide column leaves around the one screen holds the teams (yours with live HP, hers as the dossier) and the day's ranking with your record.
  - Since 2026-10-29 the challenge's rails are **app UI**, not the game: the console's panel (surface, 1px border, `--radius-xl`), theme tokens, the app's type — the BW blue menus are gone from them. `.ds-rail` itself is a neutral container; a game panel inside one (the friend battle's chat, `.ds-panel`) still carries the DS font and palette.
  - `railModeFor` decides from the column's width and the window's height. Two rails while the screen keeps 90% of its natural width; one rail (both stacked on the right) while it keeps 80%; none below that, where the bar's "Ranking" chip opens `ChallengeRankingSheet` (an app dialog — a draggable sheet on a phone), no longer a menu inside the screen.
  - Rail HP comes from the lines the playback has shown (`sideHp`, `railTeams`), never from the latest request, which already knows how the turn ends.
- **Data boxes:** Black & White's slim bar against the screen edge: name, gender, level, the HP bar in its frame behind the HP mark, and your figures under it. There are no balls in the box; they stand alone before the send-outs.
- **Home:** the challenge is the featured card of "Your day": Cynthia on a disc and her six as silhouettes (`useChallengeSummary` `lineup`, null for the wildcard). The puzzle, the next badge and the meta leader stack beside it as one-line rows.

### Black & White HUD, two layouts (2026-10-15)

- `useConsoleLayout`: **single** (≥ 1024 px) — one 4:3 screen as tall as the window, the console frame wrapping it; the room, the picker (a menu over the room), the battle with its HUD strip (message left; LUTAR / TIME DELA / POKéMON / DESISTIR right; moves replace the buttons and the left box describes the focused one; party and her team open over the field) and the result (chart above, a symmetric strip below — or the result filling the screen when there's no chart). **dual** — two screens on a phone: the field with BW's black message band on top, BW's red touch menu below (FIGHT capsule, both rows of balls, the three buttons; dimmed while the turn plays).
- One state for both: `useBattleCommands` (views main / moves / party / dossier, the focused move, keys 1–4, ←→↑↓, A, B). Renderers in `ds/DsBwCommands.jsx` (`DsTouchMenu`, `DsHud`). No BAG in this challenge: its yellow slot opens her team.
- Every sub-menu ends in VOLTAR: moves, party (unless the switch is forced), her team, the picker (Meus times → Time do dia → the room), the gate.

### The HUD in the site's material, stat stages, the mascot (2026-11-10)

Enzo: "deixar o HUD mais aesthetic e clean conforme o design e estilo do site, usando talvez também do mascote, além de exibir visualmente os buffs/debuffs". The field stays the game (sky, platforms, sprites, DS pixels, DotGothic16); everything laid over it is the app's.

- **Material:** `--hud-*`, declared once on `.ds-screen` — ink, surface, raised, edge, muted, Volt and its lip, and the stat tones. The `--bw-*` names that survive point at them, so the picker, the sheet, her team, the result and the friend battle's lobby and chat moved together. `--hud-ground` is the page's dotted ink (touch menu, picker, panels, overlays). One primary per menu: LUTAR / FIGHT / the start capsule are Volt on a lip; the teams are raised fills with an edge; DESISTIR is a ghost. A move is a raised card tinted by its type with the type's bar down its left edge; type chips use the `.type-chip` mixes.
- **HP boxes:** the BW slant stays, **painted with background layers, not `clip-path`** (the clip came and went between paints in Chrome while chips changed); yours carries a Volt line along its foot.
- **Stat stages:** `readBattleField` keeps `active.boosts` (`-boost`, `-unboost`, `-setboost`, `-clearboost`, `-clearallboost`, `-clearpositiveboost`, `-clearnegativeboost`, `-invertboost`, `-swapboost`, `-copyboost`; a switch and a faint clear them, `[from] Baton Pass` hands them on — fixture lines from a real sim run in `battleState.test.js`). `StateRow` (in `DsBattleScene`) draws them as chips on the field side of each box (under hers, over yours): arrow, stages, stat — warm for a rise, cool for a drop, the games' colours; `title` gives the multiplier (`boostMultiplier`). The chip whose line is playing pops; `StatFx` sends three arrows up (or down) over the Pokémon. Both are transform/opacity and absent under reduced motion.
- **The mascot:** his face sits at the left of the battle's message (the band on a phone, the strip's box on a desktop) as the moment's readout — `battleMood(event, facts)` in `utils/mascot/assistant.js` (tested: every moment names a real mood; he roots for the trainer). He never speaks: the message beside him does. Inside a `.ds-screen` the `--mascot-*` tokens are pinned to their dark-surface values, so he reads in every theme.
- **The sheet and her team** (the screen Enzo's reference showed): no border inside the overlay's border — tabs, the body and the cards are raised fills; the selected tab wears a Volt ring; ENVIAR is the sheet's primary and VOLTAR the quiet capsule beside it; "EM CAMPO" is a Volt-tinted chip.
- **Polish (2026-11-10, Enzo's review):** the strip's message is 9 px on an 11 px line, centred beside the face — three lines fit ("What will Gouging Fire do?" spilled under the box). In the two-rail deck the teams' rail is 85% of the ranking's. The ranking gets a step more air in a tall rail, and roomier rows only where the rail is ≥ 19rem (narrower, the extra padding cut names). **A phone's bar is crown · clock · Ranking · ⋯**: the streak and the music / sound / speed switches live in the ⋯ menu (`ConsoleMoreMenu`, a `.menu-surface`; `ConsoleSoundControls` renders the three chips on a desktop and the menu on a phone, for this console and the friend battle's — back · opponent · chat · ⋯ there), the Ranking chip keeps its label and stays during the battle, and every chip shares the row's height.
- **Conditions (2026-11-10):** the same reducer keeps what a player has to remember between turns — a side's screens and hazards (`side.conditions`, from `-sidestart` / `-sideend`; Spikes arrives once per layer; `-swapsideconditions` is Court Change), what clings to the Pokémon out (`active.volatiles`, from `-start` / `-end`; `perishN` is one chip with a count; a switch and a faint clear them, Baton Pass hands on the ones the sim copies) and the field (`weather`, `terrain`, `rooms`). Only ids in `CONDITIONS` (`utils/battleState.js`) exist: the table is the whitelist, the chip's abbreviation (SR, SPK 2, REF, LS, SUB, SEED — move names stay English, as in the battle text) and its kind. `sideConditions(side)` / `fieldConditions(field)` are what the scene draws: a side's chips follow its stat stages in the same row (volatile white, screen Volt, hazard amber), the field's row sits over her box. Turn counters are not shown — an item stretches a screen or a weather and the log never says. Still not modelled: Protect-style one-turn effects, type changes, the Substitute's own HP.

### The clarity pass (2026-11-17)

Enzo: "aprimorar o HUD do Champion Challenge, deixando ele bem clean, e mais fácil de mexer e entender". What changed, and the rule each one keeps:

- **Matchups on the moves** (`utils/moveMatchup.js`, tested): every damaging move says how it lands on the Pokémon across the field — *Super eficaz ×2 / ×4*, *Pouco eficaz ×½ / ×¼*, *Sem efeito ×0*; neutral says nothing. Only what is certain: the type chart, a Terastallized target's one type (Stellar keeps its own), and Levitate when it is the species' **only** ability; Tera Blast armed with TERA takes the Tera type. `DsBattleStage` builds `target` from `field.theirs.active` + `battle-dex.json` species (`[name, types, stats, abilities]`). A phone's tile shows word + figure under the name; the desktop card wears the figure as a corner sticker (the name keeps its width) and the info box leads its first row with the word. The desktop info box is two fixed rows — reading · type · category icon, then power · accuracy · PP — at 6 DS px, measured to fit at 1440.
- **One primary:** the desktop strip is LUTAR (full height) · POKéMON over TIME RIVAL · a flag; the phone row is flag · TIME RIVAL · POKéMON (the thumb's side). DESISTIR is `ForfeitButton` — icon only, `aria-label`, still behind `confirmAction`. Friend battles share it.
- **Scoreboard:** the phone's two loose rows of balls are one line under the status bar — *Você ●●●●●● 6–6 ●●●●●● Cynthia* (`Scoreboard`, the count is the `aria-label`).
- **Her team's sheet** shows each revealed member's types (`typesOf`).
- **The result** holds the comic strip and "Desafiar um amigo" as one quiet row under its actions (`DsResult extras`); they left the bar, which overflowed on a phone. The phone bar steps at `--space-1_5`, and below 380 px the island chip is his face alone so the countdown keeps its figures.
- **The room speaks first:** at the door, before the first step, a line says what to do (touch: "Toque num campeão para desafiar"; pointer: click or arrows — chosen by `(hover: hover) and (pointer: fine)`) and the open champions' plates breathe a ring; the first step puts both away (`DsArena` `idle`).

### The party screen (2026-11-15)

Enzo's reference was BW's "Choose a Pokémon": POKéMON now opens your six as
cards (`PartyGrid` in `ds/DsBwCommands.jsx`) before the Ficha — two columns,
the right one half a step lower, each card the icon on a platform in its
first type, the name (a Poké Ball before it for the one out), the status or
gender, the HP bar, `Lv` and the HP figures; fainted cards are grey. Built on
the screen's 8-px grid ("regra 8"): cards 36 tall, 8 apart, 4 of stagger, 8
around, a 24-tall foot — `24 + 3×36 + 2×8 + 4 + 8 + 24 + 8 = 192`. A tap
picks a card, a tap on the picked one (or FICHA) opens its sheet; the foot is
BW's message box ("Escolha um Pokémon.") until the picked one can come in,
when ENVIAR takes its place. ↑ ↓ move a row. Friend battles share it (same
`DsTouchMenu`). The Ficha's own VOLTAR returns to the party.

### The team sheet (Ficha, 2026-10-17)

BW's Summary for your own team, before and during the battle (`ds/DsTeamSheet.jsx`, data from `utils/challengeSheet.js`, tested):
the six as tabs (icon + HP), then one in full — types, level, gender, HP, status, ability, item (with its sprite), the four moves (type, category, PP in battle / power before it) and the six stats (real in battle, **base** before it, labelled).
- **Before:** in the picker, a tap on a member of the Time do dia opens its sheet; "Ficha ▸" opens a saved team's. VOLTAR returns one level; A still starts.
- **During:** POKéMON opens the sheet, **also while the turn plays** (phone: the button stays lit in the dimmed menu; desktop: POKéMON / TIME DELA beside the message in the HUD). On your turn the member shown can be sent in (ENVIAR); ← → walk the six. A forced switch opens on the first who can come in and waits for the faint to finish playing. On a desktop the sheet covers the HUD too (`.bw-overlay.is-full`).
- **Never ahead of the field:** the sheet is built from the newest `|request|` among the lines already played (`settledRequest` — the sim sends it after its turn), with HP and status from the played lines (`shownConditions`). The order follows the sim's: the active Pokémon is first, as in the games.
- Terastal Clause was on until 2026-11-09 (see **Tera and Z-Moves** below); the sheet still shows no Tera type.

### After the battle, the Pokétch, sound

- **The report** (`DsBattleReport`, top screen of the result): the M1 curve, decision by decision, diverging fill around 50% (`--ds-chart-you` / `--ds-chart-her`, validated with the dataviz script), the biggest swing ringed and named from the log (`utils/winChart.js`: `biggestSwing`, `swingCause`). The server stores `winChanceMarks` beside the curve — per point, the battle turn and the player's log length — so a swing's lines are a slice of the log. A forfeit keeps the curve so far; fewer than two points shows the room instead.
- **Dossier** (Pokétch app 2): her six from `championRoster`, dim silhouettes and "???" until sent out.
- **Sound** (`utils/challengeSfx.js`): WebAudio recipes from the spec §3.12, no files; nothing before the first gesture on the route; mute on the bar, remembered (`ptb:challenge:muted`). Battle moments map through `soundFor(event)` — one sound per hit, on the damage: `hitSuper` for a super-effective hit or a crit, `hitWeak` for a resisted one, `hit` otherwise (the hit carries its effects since the beat fold, below; the sim prints the effect *before* the damage). `versus` and `whoosh` belong to the VS card.
- **Music** (`utils/battleMusic.js`, 2026-10-20): an original chiptune loop per opponent (`champion` here, `rival` for friend battles), synthesized on the effects' context and master gain — one mute silences both — with its own switch on the bar (`ptb:battle:music`). Faster while your active Pokémon is at ≤ 25% HP; stops at the `end` moment so the result's jingle plays alone; nothing scheduled while the tab is hidden. The bar's three switches are `useBattleSound`.

### The battle UX pass (2026-12-19, F2)

The plan is `docs/plans/battle-season-steven-doubles.md` §B. It covers seven items:

- **One beat per hit** (`battleTimeline.js` `toBeats`):
  - A `supereffective` / `resisted` / `crit` effect folds into the next direct `hp` hit on the same target (`effects: [...]`). A line of dialogue waiting behind it plays after the hit.
  - The bar drains while the whole line shows: about 1.4 s from move to prompt, where it was about 2.2 s.
  - Readers get the hit through `effectOf` / `isHardHit`: the text (`challengeText`), the sound, the scene's flash and the mascot (`battleMood`, `battleBeat`). Don't read the effect as an event of its own.
- **Hold to rush** (`useHoldToRush`):
  - A finger held on the field for 220 ms plays the turn at 3× (`RUSH`): lines show whole and the `▶▶` badge appears.
  - The click after a hold is swallowed, and so is the long-press menu. A plain tap still skips a line.
- **The tap answers:**
  - The message says "Você escolheu: X" at once.
  - After 400 ms it shows the rival's thinking line with a thin progress line (`.ds-textbox__wait`, static under reduced motion).
- **The end pulls the next** (`DsResult`):
  - On a loss the primary is **Rematch**: practice with the same team, one tap, tracked as `rematch`.
  - On a win it is the champion still waiting today; the trainer walks to them in the room.
  - The team picker steps down to the quieter row.
  - A loss says how close it was, from the log (`utils/nearMiss.js`).
- **KO hints, Monday to Thursday** (`api/_lib/challenge/koHints.js`, Enzo's decision 5):
  - Under each damaging move, "KO", "2 hits" or "3+". It counts from the middle roll, ignoring crits and accuracy.
  - The hint is computed **on what the player has seen**. `knowledgeFrom(p1Lines, {foeSide: 'p2'})` → `fogClone(..., {foeSide: 'p2'})` is the mirror of the AI's I5: an unrevealed item or a bulky spread never shows through (`koHints.test.js` proves it, with real tiers that differ).
  - The hints ride the `start` / `choose` / `state` answers and are never stored. The run carries `hints: true`.
  - The chip is `.bw-hint` beside the matchup. It disappears while MEGA / Z / TERA is armed, because the estimate doesn't know them.
  - Request moves carry the sim's `id` (`battleProtocol.js`), which is what hints are keyed by.
  - To play a hint day locally: `CHALLENGE_DEV_DAY=2026-12-16 npm run dev`.
- **Seals** (`api/_lib/challenge/seals.js`, client `utils/battleSeals.js`):
  - A win earns *flawless* (no faint of yours), *swift* (≤ 10 turns) and *megaBreaker* (beat a champion's Mega without one of your own).
  - The server stamps them on `result.seals`. An official win adds them to `publicProfiles/{uid}.challengeSeals` when the profile exists.
  - That field is **server-only**: `firestore.rules` holds it equal to the stored one, like `battleRecord`.
  - They are drawn as gold ribbons (`<SealRibbon>`), stamped in on the result and listed with their tally on the trainer card. Your own card reads your public doc again after a win that earned one (`useTrainerCosmeticsStore.forget`).
- **The Mega as the daily hook:**
  - The `dailyChallenge` push names Steven's Mega (`webPush.megaDisplayName`) and opens on Steven.
  - **Build a counter team** is `/builder?counter=<stone>&vs=steven` (`counterTeamLink`). `CounterBanner`, in both builder layouts, shows the Mega, its weaknesses as toggles on the builder's own type filter (one type at a time, as the phone filters) and "Face Steven" on the free board.
  - It is offered after a loss to the Mega (a result extra) and on the Home once every board against him is lost.
- **Measured** (`utils/battlePace.js`):
  - `challenge_start` carries `rematch`.
  - `challenge_finish` adds `turns`, `seals`, `wait_p50` / `wait_p95` / `waits`: tap → answer, per turn.
  - `performance` marks `challenge:tap` / `challenge:wait` show up in DevTools.
  - The −30% target in the plan is held against these.

### The way in and the way out (2026-11-22, the living moments)

- **Power on:** the first screen of a visit, when it is the room, lights like a CRT (a white line that opens) and the room appears through an iris centred on the spawn tile (`irisOrigin(CHAMPION_ROOM)` → 46.9% 87.5%). **Power off:** "Voltar" from the result folds the picture to a line and a dot, then the room powers on again.
- **Finale:** a battle played on this screen (`finaleFor(run, startedRunId)`) ends on the **Hall of Fame** for every official win of the day (Enzo: "toda vitória do dia") — the trainer's six walk in one by one, each with a flash, then the plaque with the date — or the **blackout** for a loss or forfeit (the field closes to black around the trainer, one line). Practice runs and results opened later go straight to the figures. The result (and any badge it earned) follows when the finale hands over; the day's other moments wait (`holdMoments`).
- The moments draw **inside the DS screen** through a portal (`ds/DsMoments.jsx`, `styles/champion-moments.css`), so the field the battle ended on is what closes to black; DS rules hold there (`--px`, `--ds-*`, DotGothic16). Timings: `CHAMPION_MOMENTS` in `utils/championMoments.js` (tested), equal to the CSS.
- After a finale the next game's card rises into place (`.challenge-next-rise`).
- A tap or any key skips each one; none mounts under reduced motion.

### Move effects by type (2026-10-15)

`MoveFx` in `DsBattleScene.jsx`: eight particles at the target, a **pattern** (how they move: rise, fall, ring, slash, quake, swarm, burst; status moves sparkle) and a **shape** (flame, bubble, wisp, leaf, rock, shard, bolt, ring, sparkle, line, dot, star) per type (`FX_BY_TYPE`); a special move's particles wait for its orb. Heavy physical hits (ground, rock, fighting) shake the field (`is-shake`, the world layers only). Transform/opacity; none under reduced motion.

### Tera and Z-Moves (2026-11-09)

- **The player's, never the champion's** (Enzo: "ter tera onde couber", Cynthia "melhor não"). Terastal Clause is off; `CHOICE_PATTERN` accepts `move N terastallize` and `move N zmove`; `ai/options.js` `legalOptions` never offers either. Dynamax stays out — the sim allows it only in Gen 8. Plan and sim facts: `docs/plans/battle-gimmicks.md`.
- **One switch, three faces.** A Pokémon has at most one gimmick (a Mega Stone or a Z-Crystal rules Tera out), so `useBattleCommands` derives one (`gimmickOf`: mega → zmove → terastallize) and the MEGA button becomes MEGA, Z or TERA (in the Tera type's colour). MEGA starts on, Z and TERA off — Z and Tera are once a battle; Mega is once a battle in PvP and once per Pokémon in the challenge (Multi Mega Mod). With Z on, only the moves with a Z-Move (`canZMove[slot]`, read as `move.zMove`) can be picked and they show its name.
- **The moment:** `-terastallize` → a `tera` timeline event (line, `mega`-sized flare in the type's colour, the Mega sound) and `teraType` on the active (also read from `tera:X` in a switch's details) — the HP box adds a TERA mark. `-zpower` → a `zpower` event (line, gold flare); the Z-Move is the next `move` line. Tests: `src/utils/battleGimmicks.test.js`, `api/_lib/challenge/gimmicks.test.js` (real sim, both formats).

### Mega Evolution and the anime flare (2026-10-20)

- **Mega Evolution** works in both battle types. The request's `canMegaEvo` becomes `canMega` (`readMyRequest`); `useBattleCommands` keeps a **MEGA** switch, on by default and reset with every request, and sends `move N mega` (`M` toggles it; it sits beside the moves on a phone and beside the move's name in the HUD). The server pattern accepts it. The AI Mega Evolves whenever the sim lets it (`legalOptions`). A team saved as a Mega forme starts as its base (`toStartingForme` in `validateTeam`), so it Mega Evolves in battle. Since 2026-11-12 that forme goes out holding its stone whatever the set said, and the challenge's **Multi Mega Mod** (`api/_lib/simRules.js`) lets every Pokémon holding its stone Mega Evolve — the sim's one-a-battle limit is put back for allies on `AfterMega`. PvP keeps the games' single Mega.
- **The moment:** the sim writes `detailschange` (the new forme) and then `-mega`. The timeline emits one `mega` event naming the forme; the field swaps the sprite as of the forme line; the Pokémon turns into a white silhouette that swells into the new forme (WAAPI on `.ds-mon__body`); the HP box keeps the name and adds a MEGA mark. Mega sprites are Showdown's Gen 5 (no Gen 4 Megas exist).
- **Readers keyed by species follow `detailschange`** both ways: the sim renames a fainted Mega back to its base (`|detailschange|p2: Lucario|Lucario, L50, M|[silent]`). See `src/utils/megaEvolution.test.js`.
- **The anime flare** (`ds/DsFlare.jsx`, choice in `src/utils/battleFlare.js`, tested): neon line art (a white `--flare-core` over a wider stroke of the moment's colour) with an X glint, a four-point star, rings, a blade, rays and a dot. `hit` on a direct hit (a `-damage` with no `[from]`, tagged `strike` by the timeline) in the move's type colour; `crit` when it was critical or super effective; `mega`; `win` on a battle you won; one behind the VS slam. It uses the Web Animations API with transform and opacity only, so it costs the stylesheet one positioning rule. It is not drawn under reduced motion.

**CSS budget:** **13.53 KB gzip on 2026-11-10** (Vite's report; the HUD pass added ~0.3 KB, the polish and the condition chips ~0.2 KB — the route had already passed the old 12 KB line with Tera and the champions). Earlier: 11.75 KB gzip on 2026-10-20 after Mega, the flare and the HUD grid** (Vite's report). The route's stylesheet was 11.7 KB gzip of its 12 KB (2026-10-17, with the team sheet; 11.1 KB on 2026-10-16); **11.54 KB on 2026-10-20** — the spiral transition went, and the VS card's 2.5 KB is its own lazy chunk (`DsVersus`), loaded from the team picker on, so it never counts here. The friend battles load this stylesheet too (a shared `champion-challenge-ds` chunk) plus `battle-pvp.css`. The BW pass had layered rules over the DPPt ones; those are merged now, one rule per selector, with the DPPt panel colours gone. A refactor of this stylesheet is checked by diffing computed styles across 16 states (desktop with and without rails, phone; room, picker, ranking, battle and its menus, result with its chart) before and after. The same diff found this merge left nothing different but the dead declarations it meant to drop.

### F6: ranking, share, push (2026-10-15)

- **Ranking** (`api/_lib/challenge/ranking.js`, pure + tested): one public doc per day, `public/data/challengeRanks/{day}` — `boards.daily` / `boards.free` (top 50: score, then fewer turns, then earlier), `played` / `wins` per board, `players` (uids on a board, for `array-contains`). Written inside the transaction that ends an official run (and by an official forfeit, which only counts); practice never touches it. `state` returns `publicRanks` (top 10, counts, `mine`; the uid only for a row with a public profile — 2026-11-05, so its trainer card opens — never a guest's). `forget` removes a player (account deletion calls it, best-effort). Each winning row stamps the trainer's public profile at the moment of the win (`rankProfileOf`: avatar, frame, title, level — read from `publicProfiles/{uid}` inside the finishing transaction), so the screen gets a face without a uid; your own row uses your live avatar and frame. UI (2026-10-29): `ChallengeRanking` — app cards (place, avatar in its frame, name, turns · standing, score; #1's place in gold, your row ringed; since 2026-11-05 the top three stand on a podium and a row's detail opens the trainer card), a row opens the attempt in place (who, title, level, place, score, turns, Pokémon standing, time of the win). The result names your place.
- **Share** (`utils/challengeShare.js`): a few lines — day, difficulty, outcome, streak, place, the curve as ▁▂▄▆█ — and the link; the share sheet on a touch device, the clipboard elsewhere. Official runs only.
- **Forum card**: the share toast offers "Postar no fórum" → a `sharedChallenge` attachment (`buildChallengeShare`: day, level, outcome, figures, streak, place, the curve as blocks — no team) drawn by `src/components/ChallengeShareCard.jsx` in threads and comments, read back through `readChallengeShare` (whitelisted strings, clamped numbers — the payload is user-written; tested against a forged one). Self-reported, like a PokéPuzzle board; the ranking is the authoritative record.
- **Push**: `dailyChallenge` rides the daily cron (`api/daily-puzzle.js` `DAILY_TOPICS`), tag `ptb-challenge`, opt-out in Profile → Notifications.

### Outside the route

- **Home card** (`useChallengeSummary`, `CozyHomeView`): reads the public day, the run and the stats (≤ 3 `getDoc`) plus a `ptb:challenge:summary` cache; states guest / new / ready / active / won / lost (`challengeSummaryState`, tested), always with the countdown. ~1.3 KB gzip on the entry bundle; imports nothing from the route.
- **`src/utils/challengeDay.js`** mirrors `api/_lib/challenge/day.js` (tested over 800 instants). A run that doesn't exist is a *denied* read, not an empty one (its rule checks `resource.data.uid`) — the card treats both as "not played".
- **Account deletion** erases runs, their rounds and secret state, then the runs and the stats (two waves: a round's rule reads its run). `aiTraining` rows have no uid and stay.
- **Search** ("cynthia" finds it via `nav.challengeSearch`), the Mais sheet, `render-meta` OG tags with its own card (`api/og?page=challenge`, 2026-11-16 — the OG pass replaced the 2026-10-18 `public/challenge-og.png`; see [seo_and_landing.md](./seo_and_landing.md)), the page guide, patch notes 1.16.0.
- **Calls on mount wait for Firebase's session** (`callAuthedApi` → `auth.authStateReady()`): the app paints from a saved identity before the session is restored (wound 2026-10-15).

## Invariants (each has a test — don't break them)

1. **Nothing from `api/` reaches `src/`.** The sim is ~1 MB gzip and Cynthia's sets are the hidden information.
2. **Only the seed, both teams and the ordered choices are persisted** (`secret/state`). Every request replays (~64 ms for 42 turns). The replay never calls the AI.
3. **The AI decides on a snapshot taken before the player's choice is applied** (I1), on clones only (I2), with its own seeded dice (I3), and only from p2's channel of the log (I5, the fog).
4. **Who owes a choice comes from the sim** (`engine.owes`), never assumed — after a faint only one side is asked. `choose` answers Cynthia's forced replacements in the same request.
5. **The player's run can't be written by the player.** Runs and stats live outside `users/{uid}/` (`firestore.rules`, see [Firebase Security](./firebase_security.md)).
6. **`api/challenge.js` imports only builtins and dependency-free modules at the top** (`challenge.deps.test.js`).
7. **The fog holds both ways and through a Mega.** The AI sees the player's side only as seen (I5), and the KO hints see the champion's only as seen (`koHints.test.js`). Both find a Mega'd Pokémon by `species.baseSpecies` (`invariants.test.js`, "I5 after the player Mega Evolves"). Hints and seals are the server's; the client only draws them.

## Traps found while building it

- **`Battle.toJSON()` returns `log` by reference, and `Battle.fromJSON` adopts it.** A clone made from a raw `toJSON()` writes its imagined turns into the live battle's log — the player would receive lines from simulated futures. `engine.snapshot()` copies the log; `fog.js` gives every clone its own (`cloneOf`). Caught by the I2 replay test (live log 2,220 lines vs replay 203).
- **`gen9customgame` is a debug format**: it reports exact HP to both sides (`reportExactHP`). The challenge uses `gen9anythinggoes@@@!Team Preview,Sleep Clause Mod,Quick Thaw Mod,Multi Mega Mod` (Terastal Clause until 2026-11-09; Quick Thaw Mod since 2026-11-11; Multi Mega Mod since 2026-11-12; runs keep the format they were created with) — percentages for the other side, no debug lines. (PvP still uses customgame; see wounds.)
- **`|t:|` lines carry `Date.now()`** — stripped in `engine.js`, or no two runs of a battle are byte-identical.
- **Nothing is emitted until `battle.sendUpdates()`**; `apply` flushes after every choice.
- **Per-player channels are 1 and 2** in `extractChannelMessages` (0 is the spectator, −1 omniscient).
- **Team Preview is off** so the wildcard stays a "?" until it is sent out.
- **Revival Blessing** turns the next "switch" prompt into "pick a *fainted* Pokémon" (`reviving` on the active entry) — `options.js` handles it.
- **`getDamage` eats berries.** Estimation clones stub `eatItem`/`useItem`, or every estimate after the first sees a Pokémon without its Yache Berry.

### The VS card and friend battles (2026-10-20)

- **The VS card** (`ds/DsVersus.jsx`) replaces the spiral transition: a split band (blue for you; violet for the Champion, red for a friend), speed lines, the two portraits sliding in (your avatar: trainer sprite, else partner Pokémon, else Hilbert; Cynthia's Showdown sprite), the pixel VS slamming down (a 26 × 14 bitmap drawn as one SVG path, outline + shadow + gradient), then names, title and hexagon badges (level, streak; crown and difficulty for her). ~2.7 s, any tap or key skips it, a still card under reduced motion. `onDone` hands over to the battle; `DsVersusLazy` skips the card rather than wait more than 1.8 s for its chunk.
- **`DsBattleStage` is shared** with the friend battles through `rival` (opponent's sim name, trainer sprite, roster from the log, waiting line, labels, forfeit copy) and `music`; `DsTeamPicker` without `dailyMembers` is the friend lobby's team picker. See [Friend battles](./friend_battles.md).

## Data

See the spec §4 for every field. Paths under `artifacts/{appId}/`:
`public/data/challengeDays/{day}` (public) · `challengeRuns/{uid}_{day}[_champ][_free][_d][_p{n}]` + `rounds/{seq}` (owner reads) + `secret/state` (nobody reads) · `challengeStats/{uid}` · `public/data/challengeRanks/{day}[_champ][_doubles]` · `aiTraining/{autoId}` (anonymous, no uid; singles only).

A `choose` does the replay and the AI **outside** the transaction; the transaction re-reads `turn` and writes, so a second tab gets `staleTurn` and nothing it computed is stored.

## AI

`decide({snapshot, request, p2Lines, seed, turn, profileKey, championId, model?}) → {choice, trace}`:
knowledge + memory from the log → fogged clone → one estimation clone (memoised `getDamage`, ~0.075 ms a call) → each legal option scored by one evaluator (`attack`, `setup`, `status`, `recovery`, `utility`, `switch`; `replacement` after a faint) → one-turn lookahead on the top K (Fri–Sun) → softmax at the profile's temperature.

| Profile (days) | T / top-N | Lookahead (w·K·S) | Cynthia vs greedy robot (target) | vs random |
|---|---|---|---|---|
| dp (Mon/Tue) | 6 / 3 | — | 43.8% (40–55) | 98.8% |
| platinum (Wed/Thu) | 6 / 3 | — | 61.3% (50–65) | 97.5% |
| rematch (Fri/Sat) | 12 / 3 | 0.5·3·2 | 68.3% (60–75) | 98.8% |
| world (Sun) | 1.5 / 2 | 0.7·4·2 | 88.8% (≥ 70) | 100% |

Measured with `npm run ai:arena` on 2026-10-14 (80–120 games each, M1 loaded); decision time p95 ≈ 5 ms without lookahead, ≈ 33–37 ms with it. Zero illegal choices. `--set rematch.T=10` tries a knob without editing `profiles.js`.

**M1 (win probability)** is trained on self-play (`ai:dataset` → `ai:train`): 75.2% accurate, ECE 0.029, log-loss 0.501 against 0.576 for "more Pokémon left". It feeds the lookahead (ΔP × 600), the risk mode, Cynthia's "the battle turned" line and the post-battle chart. Its acceptance bar asked log-loss ≤ 0.50; it was installed at 0.501 with `--force` and **accepted by Enzo on 2026-10-15** (0.001 over, inside the test set's sampling error; details in the ML plan §1).

Changing the AI: bump `AI_VERSION` (patch: weights; minor: evaluator; major: model) and re-run `ai:arena`. Recorded battles are never affected (the replay doesn't ask the AI); in-progress ones change from the next decision on, so deploy AI changes at night.

## Commands

```
npx vitest run api/_lib/challenge api/_lib/ai api/challenge.test.js api/challenge.deps.test.js
AI_FUZZ=200 npx vitest run api/_lib/ai/invariants.test.js   # the full fuzz (default 6 per profile)
npm run ai:arena -- --cynthia all --vs random,greedy --games 80
npm run ai:arena -- --doubles --champion steven --vs greedy --games 100   # the champions in doubles
npm run ai:dataset -- --battles 1500 && npm run ai:train      # retrain M1
curl https://pokemonbuilder.app/api/challenge?ping=1           # then the bare GET for the self-check
```

## Our own rules and Transform (2026-11-11)

- **Quick Thaw Mod** (`api/_lib/simRules.js`): a frozen Pokémon thaws 1 time in 3 before it moves instead of the games' 1 in 5 (an extra 1-in-6 roll at priority 11, ahead of `frz`'s own). It is a ruleset registered on `Dex.data.Rulesets` when `simRules.js` is imported — `battleResolver.js`, `challenge/engine.js` and `ai/fog.js` do — and it joins a battle only through its format string, so a run or PvP battle created before it replays exactly as it was played. A new rule of ours goes in the same file and the same way. `simRules.test.js` measures the rate.
- **Transform** (Ditto, Imposter, Mew): `|-transform|p2a: Ditto|p1a: Iron Hands|…` — `readBattleField` sets `active.transformedInto` (the target as it looks, copying its stat stages, with a `transform` volatile chip, TRANSF) until the switch-out; `DsBattleScene` draws that sprite and keeps the box's own name; the timeline emits a `transform` event ("Ditto inimigo se transformou em Iron Hands!") that flashes like a Mega Evolution.

## The day's loop (2026-11-15)

Enzo approved three small moves after the games-first pass. All three read one
device record of what was played today:

- **The record.** `hooks/useGamesToday.js` keeps the device key `ptb:gamesToday`.
  It is a trainer's key, so `leaveSession` wipes it. Since 2026-11-17 the
  account's preferences doc keeps today's part too (`gamesToday`; games.md).
- **The rules.** They live in the pure, tested `utils/gamesToday.js`. Each game
  keeps its own day: the Champion's turns at midnight in São Paulo, the
  PokéPuzzle's at the trainer's own midnight.
- **Who writes it.** `markGameDone` runs when an official battle ends or is
  forfeited, or when the store loads an official battle already finished today
  (`useChampionChallengeStore`). It also runs when today's PokéPuzzle is won or
  lost (`useSessionGame`), and when the Home's own reads find either game
  finished (`useChallengeSummary`, `useDailyPuzzle`). No new Firestore read.
- **`<NextGameCard game from>`.** It hands over to the game still open today.
  Once both games are played it shows "Tudo feito hoje · novos jogos em 5h12",
  pointing at the tier list. On the tier list itself it shows only the clock,
  in gold, because both games are earned.
- **The Mais sheet's "Jogos do dia".** A game still open shows the Live Pink
  dot. A played game says "Feito hoje". The title carries two pips, one per
  game, each filled in its tone once played.
