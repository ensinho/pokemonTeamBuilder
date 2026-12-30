# The mascot (2026-11-06)

The little ghost of the app icon, drawn live. Before this it was the raster
icon (`logo-mark.webp`) in the tips, the official Gengar sprite
(`GengarPresence`, removed) in empty states and the route loader, and two
60 KB PNGs on the 404. The design proposal it implements — expressions,
poses, themes, states, motion, interactions, scenes, GIFs/stickers/video —
was approved by Enzo on 2026-11-06 ("nossa eu amei").

## The pieces

| File | What it is |
|---|---|
| `src/utils/mascot/rig.js` | The drawing as data. The outline was traced from `public/LogoCuteGengarRounded.png` and fitted to its pixels (93.5% overlap); eyes, mouths, blush, sparks, paws, props, hats and effects are parts. `mascotInner(pose)` → SVG markup. Pure, Node-safe (explicit `.js` imports). |
| `src/utils/mascot/motion.js` | Every sequence is `pose(t)`: hop, jump, celebrate, oops, wake, vanish, evolve, capture, Shadow Ball… `merge(base, ...layers)` composes them; `E.pop`/`E.glide` are the design system's springs (same constants as `--ease-pop`/`--ease-glide`). |
| `src/utils/mascot/catalog.js` | The vocabulary: 32 `MOODS` (faces) and 29 `POSES` (paws + props), `sizeTraits(px)` (the size ladder), `seasonalHat(date)`, `isNight(date)`, `personaTone(id)`. |
| `src/utils/mascot/constants.js` | What the boot path needs without the rig: `TONES`, `VIEWS` (framings), `MASCOT_SIZES`, `LOADER_SCENES` (names only). |
| `src/utils/mascot/icon.js` | **Generated** (`node scripts/build-mascot-icon.mjs`): the mascot at rest as static markup, drawn before the engine chunk lands and by the boot splash. `catalog.test.js` fails when it drifts from the rig. |
| `src/components/Mascot.jsx` | `<Mascot>`, `<MascotTip>` (same API as before: `size`, `cheer`), `<MascotIcon>` (splash, no engine), `<MascotFace>` (a still sticker for places where a face repeats). |
| `src/utils/mascot/assistant.js` | What he says as an assistant: `teamVerdict`, `homeNote`, `patienceStage`, the costumes. Pure; see "The assistant". |
| `src/components/mascot/engine.js` | The lazy chunk (≈17 KB gz): rig + motion + catalog + the controller. Loaded by `useMascotEngine`, warmed first in AppLayout's idle prefetch. |
| `src/components/mascot/stage.js` | `MascotStage`, the interactive controller: looks at the pointer, answers taps; on a `playground` also petting, long press, drag and dozing off. Imperative: frames are written into the `<svg>`, no React render per frame, and it runs frames only while something moves. |
| `src/components/mascot/ticker.js` | One shared rAF loop, none when nothing moves. |
| `src/store/useMascotStore.js` | Device prefs (`ptb:mascot`, a `DEVICE_KEYS` entry: tone + reactions + `shinyFound`), the stage owner, `react(name)`, the password `cover` flag. |
| `src/hooks/useMascotReactions.js` | Mounted by the shell: success toast → hop, error → oops; offline/online toasts. |
| `src/styles/mascot.css` | Sizes, the `--m-*` mapping, CSS loops, the bubble, the stage tile, the 404 digits. Tokens `--mascot-*` live in index.css' brand layer. |

## Using it

```jsx
<Mascot size="lg" mood="preocupado" />                        // a face
<Mascot size="xl" framing="body" pose="capturando" loop="..." />  // a pose
<MascotTip mood="animado" play="jump">Missão concluída!</MascotTip>
<Mascot size="hero" mood="perdido" pose="pataNoQueixo" playground stage label={t('mascot.label')} />
```

- **Ask by name.** Moods and poses come from `catalog.js`; never assemble a
  face in a view. A new face is a new `MOODS` entry (the tests draw every one).
- **`size`** xs 24 · sm 36 · md 48 · lg 64 · xl 120 · hero 176 · `fill`. The
  stroke thickens and blush/fangs drop at small sizes on their own (`sizeTraits`).
- **`framing`** `head` (tips, ≤ 64 px default) · `body` (paws and props) · `wide`
  (the playground). The SVG overflows its box on purpose: a hop or raised paws
  never change layout.
- **`play`** runs a sequence once (`playKey` replays it). It is the app's
  celebration, so it honours the trainer's "Reações e comemorações" switch;
  `cheer` is the old one-hop API.
- **`interactive`** looks and hops; **`stage`** also plays the app's reactions;
  **`playground`** adds petting (rub the top of the head; five and it is tired
  for 20 s, the Pokémon Refresh rule), a 450 ms hold for a Shadow Ball, drag,
  and dozing off when left alone (25 s, 12 s at night). Three taps on the
  sparks turn it shiny (unlocks the shiny tone), eight quick taps make it
  angry and it hides for a moment.
- **`coverable`**: covers its eyes while any password field has focus, peeks
  when the password is shown (the Rive login bear). One per dialog —
  `PasswordField mascot`.

## Where it is

| Surface | Mood / pose / motion |
|---|---|
| Boot splash (AppLayout) | `MascotIcon` — static icon, CSS pop + sparks + one blink |
| Every region's wait (`<Loader size="md\|lg">`, the route fallback included) | a **scene** chosen by what is loading — see below |
| Tips: PageGuide, Home welcome, JourneyCoach, Journeys lead, BadgeUnlock | xs icon · waves · jumps when a guided mission is done · crowned when all is done (still) · holds the badge |
| BuilderCoach | points (empty) → excited → determined → radiant; **celebrates only on the step to 6/6** |
| EmptyState (`mascot` prop) | `empty` peeks over the edge · `search` shrugs · `lost` (not-found pages) · `error` worries |
| 404 (NotFoundView) | 4, the mascot as the 0, 4 — the full playground |
| SessionTransition | waves and vanishes like a ghost |
| VersionUpdateModal | holds the new version, gift-wrapped (Live Pink: it is new) |
| Password fields | covers / peeks (the dialog's working state: the scene; deleting an account keeps the ball) |
| Global search, no results | shrugs (shake once per query) |
| Daily check-in result | hops, or **evolves** on a level up (the games' white silhouette) |
| Pokémon detail (desktop hero, the phone's Dados tab) | **the professor** (2026-11-13): `ensinando` (pointer up, `hat="professor"` = mortarboard + glasses, passed by name so it wins over costume and season) beside the Pokédex entry in a speech bubble — `components/pokedex/ProfessorEntry.jsx`; interactive (looks, hops), never the stage |
| PokemonBuilder Wrapped (`/wrapped`, 2026-12-03) | one `playground stage` mascot for the whole story: mood, pose and one-shot per slide from `utils/wrapped.js`, a line per slide, poke lines; the Home's invitation holds out a present (`segurandoPresente`) — [wrapped.md](./wrapped.md) |
| Profile → Aparência → Mascote | the playground, eight moods, the tone picker, the reactions switch |
| Toasts / connection | the stage mascot hops on success, says oops on error; offline/online toasts |
| Instagram reels (outside the app) | the host of every video: a mood, a pose and a short line per scene, drawn from this rig through `scripts/social/mascot-bundle.mjs` (`social_media.md`) |

## Loader scenes (2026-11-06 · fluid upgrade 2026-11-25)

Enzo, after the first round: "pode aparecer em mais telas, carregamentos de
champion challenge por exemplo e outros que atualmente eh só uma pokebola".
In 2026-11-25, inspired by `gymranks.app/carregando`, Enzo approved Proposal 1
(**"Olhos na Sombra"**, `shadowPeek` in `utils/mascot/loadingLine.js` /
`utils/mascot/bot/loading.js`, CSS in `styles/mascot.css` `.mascot--shadow-peek`)
as the default fluid loader for every screen/region wait (`<Loader size="md|lg">`,
giving hero focus to the mascot with the label, patience aside and optional
`children` stacked below him). The `scene` prop still selects the long-wait
patience line (`mascot.wait.<scene>`), and `xs`/`sm` or `scene="ball"` keep the
rocking Poké Ball alone. The `/carregando` route (`LoadingPreviewView.jsx`)
remains as a slow-motion preview lab.

| `scene` | Mood + pose | What moves (CSS, at rest) | Where |
|---|---|---|---|
| `capture` (default) | `expectante` + `capturando` | the ball rocks three times — will it hold? | route fallback, Pokémon detail, builder grid, favourites, shared team, signing in |
| `battle` | `desafiador` + `shadowBall` | the Shadow Ball's glow breathes, its swirl turns | Champion Challenge ("Entrando na sala da Cynthia…"), friend battles, the battle list |
| `pokedex` | `concentrado` + `lendoPokedex` | a page turns over the spine; the eyes read two lines, then follow it | Pokédex, moves/items/abilities (lists and pages), Speed Tiers, Meta, tournaments, best teams, the greeting picker, a Pokémon's moves |
| `think` | `pensando` + `matutando` | the thought bubble's dots | quizzes, PokéPuzzle, team compare, verifying a password |
| `search` | `curioso` + `investigando` | the lens sweeps; the eyes follow it | friends (list and search), where a Pokémon is found |
| `ball` | — | the plain Poké Ball | inside a `.ds-screen` (the friend battle's lobby panel), deleting an account |

- **It fades in after a beat** (200 ms, `.loader--scene`), so a short wait
  shows nothing. When one wait hands over to the next — the route's chunk,
  then the view's data — the second scene shows at once (`is-handoff`, the
  module-level clock in `Loader.jsx`), so the trainer sees one wait, not a
  blank beat between two.
- **Never interactive.** A controller re-renders the markup on every frame,
  which would restart the CSS loops; a loader is decorative (`aria-hidden`),
  the label or the `sr-only` text says what is loading.
- **Not the celebrations switch.** A scene's loop is a status, like the ball's
  wobble, so it runs with reactions off; reduced motion stops it (the scene
  stays, still).
- A new scene is a `LOADER_SCENES` entry naming a mood and a pose whose prop
  loops at rest; `catalog.test.js` fails if a scene names something that does
  not exist or does not move.

## The assistant (2026-11-10)

Enzo: "tenha ele como pequenino assistente em certas tarefas do sistema, com
suas animaçõezinhas, sempre quando for coeso". What he says is decided in one
pure file, **`src/utils/mascot/assistant.js`** (tested), never in a view.

| Piece | Where | What it does |
|---|---|---|
| **Recado do dia** | `components/home/MascotNote.jsx`, the greeting's second line (`HomeGreeting` `note`, `homeNote(facts)`) | ONE line a day: a friend's battle waiting → the streak (evening only, never a threat; says when a shield covers it) → the open PokéPuzzle → the Champion → "Tudo feito por hoje" (asleep at night). His still face (`MascotFace`) and the line, which is the link. Since the harmony pass (2026-11-12) it replaces the persona's question under the hello — no band, no × (a band for six words, under a question it often contradicted). Silent while a fact is unknown and for a brand-new trainer, and then the question shows. **Since the hearth pass (2026-11-12) the line is his speech bubble** (`.home-greet__says`, `home-today.css`): it hugs its words, its tail points at him in the greeting's circle, and a note that leads somewhere is the bubble itself (the fill answers the pointer, tail and all) — the persona's question wears it too, so the line under the hello is always visibly his. It arrives once on a desktop (250ms, scale + opacity); a phone's page already fades in whole |
| **Veredito do time** | `components/builder/MascotVerdict.jsx` (desktop composer, the phone's analysis sheet; his face leads the phone's analysis chip) (`teamVerdict`) | start · growing · hole · weak · complete · coverage. Reads the same analysis **and grade** as `rateTeam`, so he never frowns beside "Excelente". Cheers only a step up the trainer just made (`verdictImproved`); stays out while the beginner's coach is on screen (`builder/coachState.js`) |
| **Reaction faces** | `forum/ReactionBar.jsx`, `REACTION_KINDS[].mood` | Each battle-text line is said by his face in the line's type colour — `<MascotFace>`, a still sticker drawn once per mood and reused (no store, no controller, never loops) |
| **A wait that runs on** | `Loader.jsx` (`PATIENCE_STEPS` 4 s / 10 s) | After 4 s a second line says what he is doing ("Segurando a bola…"); after 10 s he yawns and the line admits it is long. The caller's label stays |
| **Rosto da batalha** | `challenge/ds/DsBattleStage.jsx`, beside the battle's message (`battleMood`) | The moment's readout in the Champion Challenge and friend battles: sparkling at a super-effective hit on the rival, startled at one on you, confident at your boost, worried on a turn at low HP, radiant at a win. A face only — the message is the copy. Colours pinned to the dark-surface tokens inside `.ds-screen` |
| **Trajes** | Profile → Mascote, `prefs.costume` (`COSTUMES`, `PERSONA_COSTUME`) | none (default) · the persona's (Professor / Explorador / Gamer / Elegante) · eight outfits. From 48 px up; a season's hat wins on its dates; the crown is never a costume (gold is earned) |

Rules, each from the market study (sources in the 2026-11-10 proposal):

- **The face is the readout** (Duolingo's widget, Notion AI's face): one mood
  per state. Use `md` (48 px) where the mood must read; a 20 px sticker says
  "a face in this colour", not which face.
- **He gestures, the app speaks** (Mailchimp's Freddie "does not talk"): the
  sentence is UI copy beside him, never first person.
- **One thing, closable, and silence is an answer** (Clippy had to be closed
  by hand; the Rotom Dex "would never shut up"): never a second note, never a
  note that changes its mind, nothing when there is nothing to say.
- **No guilt** (Duolingo's reminders, Forest's dead tree): the streak line
  states what the check-in keeps.
- **Do not judge early**: with one or two members every weakness is
  "team-wide" — the first capture said "Muitas fraquezas…" for a lone
  Bulbasaur, and then "Muitas fraquezas…" beside "94 Excelente". Both are tests now.

Declined on purpose: a mascot face as the toast's severity icon (the icon's
shape is what a colour-blind reader has), a floating always-on companion (the
JourneyCoach already holds that corner), mascot stickers as free-form forum
content (a new field, rules and moderation — its own change).

## The bot (2026-11-11)

Enzo, pointing at [open-bot-avatar](https://github.com/DominikScholz/open-bot-avatar):
"use tudo dele para criar NOSSO AVATAR com base no mascote … quero ELE EXATO,
só que em formato de mascote roxinho animado". The bot is the same ghost with
a body: the icon's outline turned into a solid, alive on screen, looking at
the pointer with its whole body. Every mood, pose, prop, hat, costume, tone and
reaction of the line mascot is also the bot's, because the face and the
dressing are the rig's own pieces.

| File | What it is |
|---|---|
| `src/vendor/open-bot-avatar/` | The engine (v0.2.1, MIT, Dominik Scholz), vendored from the package's `dist/` — the volume (stacked cross-sections inferred from a flat outline), the deterministic pose (breathing, sway, blinks, eye wander, the three moods), pointer following and the mood easing. Vendored, not installed, because the bot needs internals the package does not export (the volume, `planeMatrix`, `viewBasis`). **Never edit it**; the README there says how to upgrade. |
| `scripts/lib/mascotBot.mjs` → `npm run mascot:bot` | Turns the rig into an open-bot-avatar v1 definition: `headPath()` turned by the icon's 8° tilt and fitted into 0 0 100 100; the cheek barbs and the two "!" sparks are their own subpaths, so each gets its own volume. Writes `src/utils/mascot/bot/definition.js` and `public/mascot-bot.json` (paste it into the open-bot-avatar editor's Import to see him there). |
| `src/utils/mascot/bot/frame.js` | `botInner(pose, life)`: one frame as markup in **rig space** (so the stage, its zones and the views apply unchanged). The engine gives the cross-sections and the face plane; the rig's `mascotPieces(pose)` gives the face (clipped to the head's silhouette), the hat, the paws, the prop and the effects. `botMotion(mood, pose)` maps a mood to the engine's body language (joy → hop, thought → tilt and look up). Pure, Node-safe. |
| `src/components/mascot/botStage.js` | `BotStage extends MascotStage`: the same taps, Shadow Ball, petting, drag, sleep, shiny and reactions; it overrides `draw()` and the look. Alive while on screen (≤ 60 fps on the shared ticker), follows the pointer anywhere on the page for 3.5 s after it last moved, leans into a drag. |
| `src/components/mascot/botEngine.js` | The lazy chunk (≈ 17 KB gz), loaded by `useMascotBot` only where a bot is drawn. |

**How he is painted.** The engine paints every cross-section in one flat
colour; the bot shades them in eleven steps (`.bs0`…`.bs10`, mascot.css): the
far walls a deeper violet, the silhouette the line's violet, and from about
the line's width inside the outline (`LINE` in frame.js) the front plateau in
the icon's dark tile. Straight on he IS the icon — a violet line around a dark
face — and turned, the line becomes the side of a solid. Eyes and fangs stay
white in every theme (they sit on the dark front); a tone recolours the body
like it recolours the line.

**Where: everywhere the mascot was** (Enzo, same day: "use all references of
this new 3d mascot all of the website where it was previous used, and make it
a little more present"). Every `<Mascot>` and `<MascotFace>` is the bot unless
the trainer picked the line (Profile → Mascote → Formato, `prefs.form`, `bot`
by default, in `ptb:mascot`) or the caller passes `bot={false}`. Two kinds:

- **A still** (`botStill`, one frame with its own sections): a mascot that only
  shows a face — loaders (their props keep the CSS loops: the ball rocks, the
  page turns), empty-state figures that are not interactive, modals, banners,
  the battle face, the forum's reaction stickers (one still per mood, cached).
  Sections closer than a pixel apart are dropped by size; below 40 px the line
  band thickens like the line mascot's stroke (`strokeK`).
- **Alive** (`BotStage`): `interactive`, `stage`, `playground`, or a bot asked
  to `play`/`cheer`/cover its eyes. 60 fps from 120 px up, 30 fps below; stops
  off screen, in a background tab and under reduced motion.

The boot splash keeps the line icon (`MascotIcon`): it is the app icon itself,
drawn before any chunk, and a bot still would add ~5 KB gz to the entry. So
does any mascot in the instant before the bot chunk lands — AppLayout's idle
warm-up loads it right after the line engine (`warmMascotBot`) and builds the
volume (~100 ms, once) in an idle slot, so in practice the line never shows.

More present (2026-11-11):

- **Landing**: he says the stage's bubble ("Quem entra no seu time?") — xl,
  alive, the first thing on the site that looks back at the visitor
  (`.landing-speaker`). Calm (`feliz`): a landing that hops forever is noise;
  he hops when touched.
- **Recado do dia**: md → lg (at 48 px the face reads, the body does not).
- **404**: `head` framing, so the playground's ghost fills the stage between
  the digits.

Traps found while building it:

- **The engine culls the front sections in flat colour** (they never leave the
  core's outline, so they add nothing to a one-colour silhouette). Shaded,
  they are the face — `drawn()` in frame.js keeps them and culls only the
  hidden back ones.
- **A custom property resolves where it is declared.** `--bot-rim: var(--m-line)`
  on the `<svg>` ignored the tone set on the body's `<g>` (the fire bot kept a
  violet body around an orange mouth); the `--bot-*` tokens live on `.bot-root`.
- **Blink only open eyes.** Scaling an arc eye (happy, calm, sleepy) does not
  close it, it only fades it — `BLINKS` in frame.js; the line's ambient blink
  is off on the bot, the engine blinks.
- **The engine rolls the body for a mood**: the rig's mood tilt adds only half
  on top (`TILT_SHARE`), or "pensando" leans ~20°.
- The ears and the crest do not move on the bot (the outline is one cached
  volume, ~100 ms to build); the body's squash, roll and turn carry it.

## The companion (2026-11-11)

Enzo, after the bot: "improve its presence by showing interactions on
minigames, such as champion challenge, pokepuzzle, quiz and foruns", then
"add him on guides too, meta and tournaments and a little on pokedex". A
place says what just happened — a **beat** — and one pure table says his face
and gesture (`GAME_BEATS` / `gameBeat` in `utils/mascot/assistant.js`, tested):

| Beat | Face · gesture | Emitted by |
|---|---|---|
| `start` | determinado · nod | a quiz starting; the meta hub's page or rating cut changing |
| `found` | animado · hop → from 3 in a row empolgado · jump → every 5th brilhando · spin | a right answer (quizzes) |
| `close` / `miss` | curioso · nod / preocupado · shake | a PokéPuzzle guess with / without a letter in place; a quiz miss |
| `repeat` / `invalid` | desconfiado / confuso · shake | already found; not a Pokémon |
| `hint` | travesso · sparks | PokéPuzzle's hint |
| `win` / `perfect` / `lose` | radiante / empolgado · celebrate, triste · oops | the end of a game (an end holds; a passing face goes back after `hold`) |
| `posted` / `commented` / `liked` / `reacted` | radiante · celebrate / animado · nod / apaixonado · nod / brilhando · sparks | the forum store's actions; `liked` also a new favourite Pokémon |

- **`useMascotBeat()`** gives a view `[beat, emit]` and counts the streak;
  **`<MascotCompanion beat rest restPose listen>`** draws him alive (stage by
  default). `listen` also takes the app's beats — `useMascotStore.emitBeat(kind)`
  from a store — only those after he mounted.
- **Battles** (`DsBattleStage`): the face beside the message is alive now and
  gestures at the big moments only (`battleBeat`: a knock-out, a big hit, the
  trainer's gimmick, the end).
- **Where:** PokéPuzzle (beside the tries; the result's medal is him, the burst
  behind a win), the Generation and Category quizzes (the feedback line), the
  forum (the feed's header, the comment composer), the guides (the index's
  professor in a mortarboard; the end of a guide, where he hops once it is
  read), the meta hub's switch (a pose per page: clipboard, pointing, the lens),
  the Pokédex's title (curious while searching).
- **Only the trainer's own act** moves him: a run or a day that loads finished
  shows his resting face, never a replayed celebration. `celebrate` is only
  for an end (a win, a post) — a test pins that list.
- **Trap:** the PokéPuzzle medal had `.pokepuzzle-result-badge svg { 1.5rem }`
  for its icon, which shrank the mascot's own `<svg>` to a dot in the corner of
  the burst — scope a container's icon rule (`:not(.has-mascot)`) before
  putting a mascot inside it.
- The 1.24.0 patch notes introduce him (`MascotBotVisual`): the line drawing
  gives way to the body, which rises with the pop spring and waves once.

## O plantão (2026-11-17)

Enzo approved the proposal "Fantasminha de plantão" ("EU AMEI! TA INCRIVEL",
phases 1 and 2): he gets a job between visits, a gesture in each of the day's
games and the friends' meadow. What he says stays in pure, tested files.

| Piece | Files | Rules |
|---|---|---|
| **The round and its receipt** | `utils/mascot/roundReceipt.js`, `store/useRoundStore.js` (`ptb:mascot:round`, a trainer key; `startRoundKeeper` in AppLayout), `mascot/RoundReceiptDialog.jsx` (lazy) | A brand-new trainer gets a baseline, never a receipt. Then, once a day, the note of the day says "Trouxe o recibo da ronda" (`homeNote` `receipt`, after a friend waiting). The receipt compares today with the last round: the four games (new / open / played), a friend who passed the trainer on a board since then (the Pokégear's `passed` entries, ≤ 2), the streak (≥ 2, a fact, never a threat), and — only when a new month of usage lands — the team's ranks in the meta (the usage file is read at most once a month). Opening it takes the round. |
| **The day's receipt** | `dayReceipt` (same file), the Jogos page's button | Rows per game from what each noted; the full days counted (`withFullDay`: a count, a gap never takes one away); gold stamp only at four of four; "Postar no Diário" = `sharedReceipt`. **As an image** (2026-11-17, Enzo: "salvar/exportar imagem, e share via Instagram ou X"): `components/mascot/drawReceiptShare.js` draws the same paper on the brand violet, 1080 × 1350, with a QR to /games (geometry, post text, X link and file name in the pure `utils/receiptShare.js`). Drawn when the dialog opens so a phone's share sheet gets the tap's gesture. Salvar → share sheet on a phone (Save Image), a download elsewhere; Instagram → the share sheet, or download + instagram.com on a desktop (no web composer); X → the share sheet, or the image copied to the clipboard + the `x.com/intent/post` composer with the post text and the /games link. |
| **The island** | `utils/liveIsland.js`, `LiveIsland.jsx` (lazy), `styles/live-island.css` | The exception to "no always-on companion", approved on its conditions: only while something is live (a friend's battle waiting, the quiz or the PokéPuzzle of the day half-way, the receipt), one at a time in that order, never beside the JourneyCoach, never on the thing's own page, never in the console or a battle. "Agora não" puts it away until it changes. **Inside the games it is always there** (Enzo, 2026-11-17: "ela pode aparecer toda vez que eu tiver dentro dos jogos"): on /games, /quiz, /pokepuzzle and /tier-list it holds the day — the pips, what is left, each game a tap away, the next one (or the day's receipt at four of four) as its action — unless a friend's battle waits; not in the Champion's console. While it is up the page keeps its room at the end of the scroll (`html[data-island]` → `--island-room` in the dock's reservation), so a game's last row never stays under it. Phones: above the dock; desktop: the coach's corner. **It never covers the page's own action** (Enzo, 2026-12-30): while the day's pill would sit over a `.btn-primary` it sinks into the dock's Jogos tab — his face for the glyph, "Jogos 0/4" for the word (`DockTab`, `useIslandStore`) — and comes back when the button has scrolled clear. The rule is `tucksIntoDock`; the overlap is `useCoversPrimary` (an IntersectionObserver cropped to the pill's band). Only the day tucks in, never a battle, and a dock with no Jogos tab (a competitive-only trainer's) keeps the pill floating. Live Pink only for a battle; gold only at four of four. |
| **PokéPuzzle** | `gameBeat('hint', { letter })`, `MascotCompanion` (pose/extra/tone/framing from a beat), `mascot/PixelReveal.jsx` | The hint: he holds up the sign with the letter. A win just made resolves from 6 px to the artwork (4 steps, < 600 ms); a day loaded solved shows it still. |
| **Quiz** | `utils/mascot/mime.js`, `CategoryGuesserView` | "Pede uma mímica", once a run: he takes the colour of a missing Pokémon's first type and that type's gesture (`MIME_GESTURES`, every pose real — tested); the line gives type · height (battle dex) · generation. Never a name. |
| **Tier list** | `utils/tierOpinion.js`, `tierList/TierOpinion.jsx` | His list of the same theme — base stat total, a Ghost one tier up, the Gengar line always S, said on the card — and how much it agrees with a *complete* themed list. A face and a line, no celebration. |
| **Champion** | `utils/battleStrip.js`, `BattleStrip.jsx`, `views/challenge/BattleStripDialog.jsx` | The console bar's "Tirinha" chip after a battle: three panels (her opening, the turn it turned on — the trainer's gimmick first —, the end) with his face and the battle's own lines (`eventText`). Posting carries `sharedChallenge.strip` (checked by `readStrip`), drawn again in the thread. |
| **The meadow** | social_heart.md | His friends as ghosts, `publicProfiles.mascot`. |

`<Mascot tone="brand">` forces the brand's violet (a friend's ghost with no
colour of its own must not wear the viewer's).

## Rules (from the creative direction and the design system)

- **One per screen.** The stage is held by the most recently mounted `stage`
  mascot; app reactions go only there.
- **Quiet in the middle, loud at the peak.** A celebration answers the
  trainer's own act (sixth member, a guided mission, a check-in). Never on
  data that loaded: opening the builder on a full team does not celebrate.
- **Gold only when earned** — crown, trophy, badge, streak flame, the shiny
  sparkle. Live Pink only for new things (the update's ribbon, a letter's dot).
- **The text carries the message.** The drawing is `aria-hidden`; a
  playground is focusable and labelled (`mascot.label`).
- **Motion:** loops are CSS, transform/opacity only (breathe, float, Zzz,
  thinking dots, sparkles, the loader scenes' ball, Shadow Ball, page, lens
  and eyes) and stop under reduced motion;
  everything else is a short JS one-shot. Under reduced motion every state
  still changes, without travel (`keyFrame`).
- **No raw colours.** The rig paints with `--m-*` (mapped from `--mascot-*`)
  or canon type colours; a tone is one inline `--m-line`.

## Budgets (measured 2026-11-06)

Entry JS 148.4 → 151.8 KB gz (+3.3: the icon markup, the component, the
store), CSS +1.4 KB, the engine chunk 17.4 KB gz off the boot path. The loader
scenes (measured against the commit before them): entry 151.8 → 152.2 KB gz
(+0.4, the Loader now draws the mascot), CSS +0.2 KB, engine 17.4 → 17.7 KB gz. In
exchange the boot splash no longer requests `logo-mark.webp` (7 KB), empty
states and the loader no longer fetch the Gengar sprite, and the precache
drops 50 KB (the 404 PNGs).

The assistant (measured 2026-11-10 against `main`): entry 159.49 → 161.05 KB gz
(+1.56: the note, the verdict, the sticker, the copy of one language), engine
17.86 KB gz.

## Media

`npm run mascot:export` (`scripts/export-mascot.mjs`) renders the rig frame by
frame in Chromium and encodes with ffmpeg: GIFs for e-mail/Discord (Outlook
for Windows shows only the first frame, so the first frame carries the
message), WebP 512 stickers with a die-cut edge (WhatsApp: ≤ 500 KB
animated), a WebM VP9 sticker for Telegram (≤ 256 KB, ≤ 3 s). It needs
`playwright` (or `playwright-core`) and `ffmpeg` on the machine; neither is a
project dependency. Output goes to `mascot-export/` (git-ignored).

## Tests

`bot/bot.test.js` (the definition validates, matches the rig and the
shipped JSON; every mood and pose draws without NaN; the face hides when the
front turns away; the line and tile shades are there; sparks follow the mood),
`rig.test.js` (outline pinned, every part/mood/pose/effect draws without NaN,
sanitising, tones), `motion.test.js` (springs, every sequence finite and ending
at rest, responses short, a key frame for reduced motion), `catalog.test.js`
(seasons incl. Carnaval from Easter, night, size ladder, the icon guard,
every loader scene names a real mood and pose and loops at rest),
`components/Loader.test.jsx` (scene for a region, the ball for a control or
on request, the label always there).

## Traps (found while building it)

- **The tone lives inside the markup** (`m-root`'s `style`), not on the
  `<svg>`: a sequence can then change it mid-play (the shiny easter egg did
  nothing while the tone sat on the wrapper).
- **A playground at rest may be asleep.** Its mode layers override the face,
  so the component pokes the controller when its props change — picking a
  mood in the Profile room wakes him (with the startle) before showing it.
- **The route fallback only shows on a direct load.** Client-side navigation
  keeps the old page while a lazy chunk downloads (a transition); to look at
  the loader, hold the chunk and load the URL.
- **`utils/mascot/*` import with explicit `.js`**: the export script and the
  icon generator run them in Node.
- **A loop inside the rig needs its own `<g>`.** A CSS `transform` replaces
  the element's `transform` attribute, so a looping part is wrapped
  (`atRest()` in rig.js) inside the group that positions it; a loop class on
  the positioned group itself would throw the part to the rig's origin.
- **A Suspense swap renders the new view before the fallback unmounts**, so
  the handoff counts scenes on screen (mount/unmount effects), not the last
  one that left.
- **`icon.js` is generated** (`npm run mascot:icon`); edit the rig, then
  regenerate — `catalog.test.js` says when.
