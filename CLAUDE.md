# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**PokemonBuilder** — the product name everywhere a user sees one (live at https://pokemonbuilder.app). A Pokémon team-building web app. Pure client-side React SPA (Vite) backed by Firebase (Auth + Firestore) for persistence, plus a single Vercel serverless function for admin email replies. Data comes from PokéAPI, fronted by a pre-baked static cache.

The brand is `SITE_NAME` in `src/utils/seoPages.js` and `seo.siteName` in `translations.js` (renamed from "Pokémon Team Builder" on 2026-10-26, to match the domain pokemonbuilder.app). Its logo is the brush-lettering wordmark `<BrandWordmark>` (`public/logo-wordmark.svg`, vectorised from the original art: "Pokemon" white, "Builder" violet, thick dark outline) — alone in the expanded rail, beside the Gengar icon `logo-mark.webp` on the boot splash and landing. The icon stays the favicon, the app icon and the collapsed rail's mark. **Some old names stay on purpose** — they are identifiers, not copy, and renaming them loses data or breaks links: the Firestore `appId` (`pokemonTeamBuilder`), every `ptb*` storage key / notification tag, the GitHub repo and its Pages base path `/pokemonTeamBuilder/`, and the admin mailbox `pokemonteambuilderadmin@gmail.com`. "Team Builder" as the name of the `/builder` feature is also not the brand.

## Commands

```bash
npm run dev            # Vite dev server (localhost:5173)
npm run build          # production build to dist/
npm run preview        # serve the production build (localhost:4173)
npm run lint           # eslint . --max-warnings 0  (zero-warning gate)
npm test               # vitest run (unit tests for src/utils/*)
npm run test:watch     # vitest in watch mode
npm run deploy         # build + publish dist/ to GitHub Pages (gh-pages branch)

# Rebuild the static PokéAPI cache in public/data/ (see "Data layer")
npm run data:cache                 # index, reference data, manifest
npm run data:cache:details         # also fetch full details for ids 1-151
node scripts/build-pokemon-cache.mjs --all-details   # all 1025
```

Quality gates: `lint` (zero warnings) plus `npm test` (Vitest). Tests cover the pure domain logic in `src/utils/` (`teamAnalysis`, `showdownExport`) and the serverless battle code in `api/` — colocated as `*.test.js` throughout. Add tests for new pure utils there; keep heavy domain math out of stores so it stays testable. `api/battle-turn.test.js` is the exception to "pure only": it drives the real HTTP handler against an in-memory Firestore stub, because the bugs that actually bite there live in the handshake between the endpoint and the simulator, not in either one alone.

## Deploy targets (dual)

The app deploys to **two** places, and `vite.config.js` `base` adapts automatically:
- **GitHub Pages** (`npm run deploy`) → base path `/pokemonTeamBuilder/`.
- **Vercel** (the live domain) → base `/`, set via the `VERCEL` env var.

Override with `VITE_BASE_PATH` if needed. The `/api/*` serverless function (`api/send-admin-reply.js`) only runs on Vercel.

Routing uses **`LocaleRouter`** (`src/components/LocaleRouter.jsx`, mounted in `src/main.jsx`): `BrowserRouter` with the language folded into the basename — English at the root, Portuguese under **`/pt`** (`src/utils/localePath.js`) — so routes and `navigate()` never mention the language and both versions are indexable. The language store is the authority after arrival; `setLanguage` moves the URL. Real paths are what search engines index. Legacy `#/...` links are rewritten to their path equivalent before the router mounts, so old bookmarks still work. **The `vercel.json` rewrite is load-bearing** — every non-`/api` request goes to `api/render-meta.js`, which serves the SPA shell with per-route OG tags. Removing it breaks deep links and social previews. Titles/descriptions for every route come from one table, `src/utils/seoPages.js` (copy under `seo.*` in `translations.js`), read by both `render-meta.js` (which also writes `lang`, hreflang, JSON-LD and a prerendered body) and `useDocumentMeta` — see `docs/modules/seo_and_landing.md` before adding an indexable route. `/about`, `/methodology`, `/privacy` and `/terms` are `src/content/sitePages.js`: the privacy page lists what is stored and the methodology quotes the scoring code, so **a new user collection, a new tracker or a changed formula updates them in the same commit**. `render-meta` also decides existence (unknown paths and entities are 404 + `noindex`), and `/` never reaches it — the build writes the English home into `dist/index.html` (`scripts/lib/prerenderHome.mjs`) and the function reads its template from `dist/shell.html`. (It changed from HashRouter on 2026-07-01; the docs said otherwise until 2026-09-04.)

## Architecture

### State: Zustand stores (`src/store/`)
All app state lives in Zustand stores, **not** React Context. Stores are the source of truth and often call each other (`useAuthStore` reads `useThemeStore`/`useLanguageStore`/`useToastStore`). Key stores:
- `useAuthStore` — Firebase auth lifecycle (anonymous → email link upgrade), trainer streak, greeting Pokémon, profile hydration. `initAuth()`/`cleanupAuth()` are wired in `App.jsx`.
- `useFirestoreTeamsStore` — real-time `onSnapshot` listeners for saved teams + favorites; tracks the `activeTeamId` (mirrored to localStorage as `ptbActiveTeamId`).
- `useActiveTeamStore` — the team currently being edited **and the type-coverage engine** (see below).
- `useReferenceStore` — generations/items/natures, fetched once on boot.
- `usePokedexStore`, `useQuizRunsStore`, `useForumStore`, `useLanguageStore`, `useThemeStore`, `useToastStore`.

Several stores have thin hook wrappers in `src/hooks/` (e.g. `useActiveTeam`, `useFirestoreTeams`, `useQuizRuns`) — prefer these in components.

### Type-coverage engine
The core domain logic. `src/constants/types.js` holds `typeChart` (per-type `damageTaken`/`damageDealt` multipliers, the full Gen-6+ chart) plus `typeColors` and `typeIcons` (imported PNGs). The pure engine lives in **`src/utils/teamAnalysis.js`** (`analyzeTeam(team, pokemonsList)` multiplies per-Pokémon `damageTaken` across types to derive weaknesses/resistances and suggest fillers) and **`src/utils/showdownExport.js`** (`buildShowdownExportText`). `useActiveTeamStore` keeps thin wrappers (`recalculateAnalysis`, `buildShowdownExportText`) that delegate to these utils — call the store methods from components, edit the math in the utils (both have `*.test.js`).

### Routing & layout
`App.jsx` is a thin shell. **`src/components/AppLayout.jsx` is the real entry point** — it owns the sidebar, all modals, and the `<Routes>` (`/` — the landing on a first visit via `HomeEntry`, the trainer's Home otherwise — `/types`, `/builder`, `/pokedex`, `/favorites`, `/quiz`, `/pokepuzzle`, `/teams`, `/profile`, `/feed`, `/admin`). It's large and central; expect most cross-cutting wiring to pass through it. Views live in `src/components/views/`, modals in `src/components/modals/` (both barrel-exported via `index.js`). The global search (`CommandPalette`, ⌘K / `/` / the header's search control) is lazy-loaded from AppLayout and ranks local data through `src/utils/globalSearch.js` — extend it with a new group rather than adding another search UI. **During a battle it opens Pokémon, moves, abilities and items in the non-modal `QuickLookPanel` instead of navigating** (the battle screen holds `useQuickLookMode`; `docs/modules/components.md`).

### Journeys (`src/utils/journeys.js`, `docs/modules/journeys.md`)
The onboarding: five levels of missions (`/journeys`, the Home's "Sua jornada" card, the floating `JourneyCoach`), each level rewarded with a journey badge. Missions are pure predicates over facts that `useTrainerBadges` evaluates once (`stats.journeys`); actions no collection records are `markJourney(mark)` in `useAuthStore` (synced to the preferences doc). The Quiz is one page with two modes (`/quiz`, `?tab=categories`; `/guesser` redirects). PokéRoom was removed on 2026-10-17 (`/pokeroom/*` redirects to the Quiz).

### Navigation and failures (`docs/modules/navigation.md`)
Back is the browser's Back: `useSmartBack` steps through the trail (`utils/navTrail.js`, kept by `<ScrollKeeper>`), names the place (`utils/backNavigation.js` — a new route needs an entry) and restores its height; never `navigate(path)` for a back button, never scroll to the top in a view's effect. Menu entries are `<Link>`s through `useMenuNavigate` (a list reopens as it was left). The desktop Pokédex card is an address (`?peek=`, `usePokedexPeek`): push to open, replace to step, back to close. A lazy page or dialog is `lazyView` (never `React.lazy`) inside `<LoadBoundary>` / `<LazyLayer>`; a data hook returns `failed` + `retry`, and the view draws `<LoadError>` before its empty state.

### Trainer profile (`src/utils/trainerProfile.js`, `docs/modules/trainer_profile.md`)
The onboarding — since 2026-11-12 the **Primeira Jornada** (`components/onboarding/FirstJourney.jsx`, lazy, rules in `utils/firstJourney.js`: the 3D mascot through peek → tour → questions → persona → an optional account → done, the login of the landing inside it; two panels from 64rem; "Continuar com o Google" — `services/googleAuth.js`, hidden until the Firebase provider is on, `docs/modules/google_sign_in.md`) — asks what the trainer came for — competitive, the games, minigames; level and format for the competitive — and saves it as `trainerProfile` in `useAuthStore` (localStorage + the preferences doc). Every surface asks the pure util what it means (rail order, dock tab, Home "Para você", journey tags, the builder's first regulation) — never re-derive a persona in a view. It offers itself on Home once and records a skip when closed; it never opens over content.

### Creative direction (`docs/modules/creative_direction.md`)
**The bar for every new screen, set by Enzo on 2026-11-05** after the trainer-profile onboarding ("essa criatividade foi insana e quero ela pro futuro definitivamente"): the scene answers the user, and Pokémon's own devices are the UI language — an evolution line for progress, a silhouette for "not chosen yet", type colours as tones, official artwork as the protagonist, gold only for what is earned, motion inside the element (icons animate their own parts). Every trainer gets something only theirs (the trainer card's uid pixel banner, the team sheet in their lead's colour). Still inside the design system's rules. Read the doc before designing anything new.

The **trainer card** (`components/trainerCard/TrainerCardDialog.jsx`, `openTrainerCard()` from `useTrainerCardStore`) is how another trainer is shown — never build a second profile popup. Its streak/persona/month come from `publicProfiles` (rules + privacy page updated together).

### Mascot (`docs/modules/mascot.md`)
The icon's ghost, drawn live (2026-11-06): `<Mascot mood pose size>` / `<MascotTip>` from `src/components/Mascot.jsx`. The rig (`src/utils/mascot/rig.js`, outline traced from `LogoCuteGengarRounded.png`), motion (`motion.js`, every sequence a pure `pose(t)`) and vocabulary (`catalog.js`: moods, poses, seasons) load in their own chunk (`components/mascot/engine.js`); until then the static icon (`utils/mascot/icon.js`, **generated** by `npm run mascot:icon` — a test fails when it drifts) is drawn. Ask for moods and poses by name, never draw a face in a view. A region's wait is a scene of it: `<Loader size="md|lg" scene>` (capture · battle · pokedex · think · search, `utils/mascot/constants.js` `LOADER_SCENES`); `xs`/`sm` keep the Poké Ball. One per screen (`stage`); celebrate only the trainer's own act; loops are CSS transform/opacity only; colours are `--mascot-*` tokens in the brand layer. Device prefs live in `useMascotStore` (`ptb:mascot`, a DEVICE_KEYS entry). **As an assistant (2026-11-10)** what he says is `utils/mascot/assistant.js`'s call — the Home's one note a day (`MascotNote`), the builder's verdict (`MascotVerdict`, which must agree with `rateTeam`), the loader's long-wait line, the costumes, his face beside the battle's message (`battleMood`) — never a view's; a face that repeats (forum reactions) is `<MascotFace>`, the still sticker. **The bot (2026-11-11)** is the same ghost with a 3D body — the open-bot-avatar engine, vendored in `src/vendor/open-bot-avatar` (never edit it), painting the rig's own outline (`npm run mascot:bot`) with the rig's face on its front plane (`utils/mascot/bot/frame.js`, `BotStage`). Every `<Mascot>`/`<MascotFace>` is the bot (a still when it only shows a face, alive when interactive) unless Profile → Mascote → Formato says line; the boot splash keeps the line icon. **As a companion** a place emits beats (`useMascotBeat`, or `useMascotStore.emitBeat` from a store) and `<MascotCompanion>` shows them — `gameBeat`/`battleBeat` in `assistant.js` decide the face and gesture, never the view (games, forum, guides, meta, Pokédex). **On duty (2026-11-17, "Fantasminha de plantão")** he takes a round between visits and hands over a receipt (`utils/mascot/roundReceipt.js`, `useRoundStore`), shows what is live on the island (`utils/liveIsland.js` — only while something is live, and always on the pages of the day's games, where it holds the day; never beside the JourneyCoach), has a gesture in each daily game (the hint's sign, the quiz's mime, his tier list, the Champion's comic strip) and stands with the friends' ghosts in the meadow (`publicProfiles.mascot`, the poke) — mascot.md "O plantão".

### Brand intro (`docs/modules/brand_intro.md`)
The boot splash and the Primeira Jornada's `hello` screen (2026-11-22): the official brush wordmark painted on by a stroke, the night (`--intro-*`) closing in through the mascot's silhouette, the corner ghosts and stickers, an orbit, and the exit through the same silhouette into the app. `<BrandIntro>` (`components/brand/`) plays keyframes sampled from the pure timeline in `utils/brandIntro.js` with the Web Animations API — compositor-only, no JS per frame. It never holds the app for the show: a seen splash stays only until the name is legible; the first intro on a device plays whole (`ptb:brandIntroSeen`, a `DEVICE_KEYS` entry).

### PokemonBuilder Wrapped (`docs/modules/wrapped.md`)
The year as a story at **`/wrapped`** (2026-12-03, Enzo: "similar ao Spotify Wrapped… com o mascote super interativo… compartilhar em redes e story"). **`utils/wrapped.js` decides everything** — the season (Dec 1 → Jan 15, when the Home's `WrappedInvite` shows for every trainer), the figures, the Pokémon and type of the year, the archetype, which slides exist (a slide with nothing to say is left out, never a zero; no fake "top X%") and the mascot's mood/pose per slide. `WrappedView` snapshots it when the story starts; `WrappedStory` plays it (tap/hold/swipe/keys, the night and the mascot carried across slides); the poster is the PNG from `drawWrappedShare.js` (9:16 / 4:5, share sheet, Instagram, X, link). `noindex` (render-meta), no new collection.

### Living moments (`docs/modules/living_moments.md`)
Scenes that answer the trainer's own act (2026-11-22): the level up as the evolution screen, the full day as the fourth capture handing over to the gold-stamped receipt, the sign-out as the brand intro in reverse (and the arrival after its reload), the Champion Challenge's power on, Hall of Fame (every official win of the day), blackout and power off; then the badge case (BadgeUnlockModal), the trainer card printed at the Jornada's end, the friend battle's verdict (the VS card again, `DsVersus verdict`) and the account's first team going into Bill's PC. A place emits `playMoment(kind)` (`store/useMomentStore.js`) and `<MomentLayer>` plays the queue; a place with its own scene holds it (`holdMoments`). Each is a pure timeline in `utils/` (`livingMoments.js`, `championMoments.js`) played with Web Animations; resting CSS is the scene's end, so reduced motion shows it finished. Never from data that arrives.

### The games first (2026-11-15) and the tier list (`docs/modules/tier_list.md`)
Enzo refocused the site on its daily games: the trainer profile has two interests (competitive, games — `franchise` is read as `minigames`), the Home's hero is the Champion for everyone but the competitive-only Strategist, the Mais sheet leads with "Jogos do dia" and every other section is three equal cards, a finished game points at the next one still open today (`<NextGameCard game from>`; what was played is `useGamesToday` / `markGameDone` over the pure `utils/gamesToday.js`, a device record `ptb:gamesToday` mirrored to the account's preferences doc as `gamesToday` since 2026-11-17 — the Mais sheet shows the open dot and the day's two pips from it), and the Champion's POKéMON opens BW's party screen. **`/tier-list`** is the tier list maker: rules in `src/utils/tierList.js` (templates, board operations, the image's layout — tested), the image drawn by `components/tierList/drawTierList.js`, boards kept on the device (`ptb:tierList:v1`) and in the account (`users/{uid}/tierLists/boards`, `services/tierListSync.js`, merged per board on a stamp); a list travels as `/tier-list?r=` (ids only, never its name), previewed by `api/og.js?tierlist=`. The Champion result and the PokéPuzzle result point at each other through `<NextGameCard>`.

### Jogos — the day's four (`docs/modules/games.md`)
The games pass (2026-11-15, Enzo: "facilitar todos — Champion Challenge, PokéPuzzle, Quizzes e Tier list… que joguem os outros e joguem mais nos outros dias… sempre com a opção de compartilhar no fórum"). **The day has four games**: the Champion, the PokéPuzzle, the **quiz of the day** (`utils/dailyQuiz.js`: one category, the same ≤10 Pokémon for everyone) and the **tier list of the day** (`utils/tierTemplates.js` `dailyTierTemplate`). What was played is `DAILY_GAMES` in `utils/gamesToday.js` — every surface that counts the day reads it (`useGamesToday`, `<DayPips>`), never its own list. **`/games`** (`GamesView`) shows the four with where each stands: a belt of four Poké Balls, cards whose art is a silhouette until played, one primary (the next still open). The phone dock's fourth tab is Jogos for anyone who plays (`personaDockSlot`; `'challenge'` gives the Champion the tab back). A tier list and a quiz post to the Diário through `utils/gameShare.js` (`sharedTierList`, `sharedQuiz` — ids and figures, never a list's name or a Pokémon's) with `useDiaryShare` / `<DiaryShareButton>` — never a second "post to forum" flow. The hub's classes are `.daygame*` / `.belt-ball*`: `.game-card` and `.day-ball` belong to other sheets.

### The social heart (`docs/modules/social_heart.md`)
The forum is the Centro Pokémon (2026-11-06): the **Diário do dia** (one topic per day; puzzle and Champion shares land there), battle-text reactions, the **Pokégear** inbox (`users/{uid}/inbox`, server-written via `battle-notify` kinds — ids only, recipients re-derived), @mentions, the weekly tournament, Q&A and team verdicts; the Champion Challenge has **Sua liga**, a weekly season and "Como venceu"; the puzzle shows the day's distribution and friends' grids. Persona journeys have a chapter 2. Home's **Hoje no Centro** and the Friends page's **Atividade** read one polled store (`useCenterStore`) and one pure timeline (`utils/friendActivity.js`) — never a second friend feed. Everything rides existing endpoints and the daily cron — no new function.

### Rewards (`docs/modules/rewards.md`)
Trainer Level (XP computed from stats in `src/utils/trainerLevel.js`, never spent — no currency), the daily check-in (`src/utils/dailyCheckin.js`, streak shields; the daily PokéPuzzle checks in too) and cosmetics (`src/constants/cosmetics.js`: frames, titles, reward themes). `useRewardsStore` **records** XP/unlocks/equips (localStorage + preferences doc) so views never derive them on render; only `useTrainerBadges` computes, and it never celebrates data that arrives. Draw a trainer's avatar through `<FramedAvatar>` so it wears their current frame. A new frame/title id must also go in the `publicProfiles` rule list in `firestore.rules` (a test checks).

### Data layer (`src/services/pokemonDataCache.js`)
Three-tier cache for PokéAPI data, all funneled through `fetchJsonCached`:
1. In-memory `Map` (per session).
2. `localStorage`/`sessionStorage` with TTL + a versioned `ptb:pokemon-data:${CACHE_VERSION}:` key prefix (reference data → local/30d, volatile → session/24h). **Bump `CACHE_VERSION` in `pokemonDataCache.js` whenever the shape of any cached file changes** — otherwise long-TTL users get a broken UI from a stale-format cache after deploy (a one-time sweep purges old versions).
3. Network — **static pre-baked JSON in `public/data/` is preferred over live PokéAPI**. A `cache-manifest.json` declares which static files exist; `getStaticPokemonDetail` consults it before falling back to PokéAPI. `scripts/build-pokemon-cache.mjs` generates all of `public/data/` (index, generations, items, natures, moves, per-id details, manifest).

**The Pokédex/Team Builder list loads from `pokemon-index.json`** (1025 entries with `id`, `name`, `types`, `generation`; sprites derived from id via `pokemonSprites.js`) — loaded once, then filtered/searched/paginated **client-side** in `usePokedexStore`. It does **not** query Firestore for the list (that was a perf wound — see `docs/wounds.md`). The detail panel still lazy-loads the full doc from the Firestore `pokemons` collection (or static detail / PokéAPI) on click.

**Sprite hosts go through `src/utils/assetHost.js`** — never hardcode `cdn.jsdelivr.net` or `play.pokemonshowdown.com`. `VITE_ASSET_MIRROR_URL` points them at our Cloud Storage copy (filled by `npm run assets:mirror`), so networks that block "games" still get images; a file missing there falls back to its origin (`docs/modules/asset_mirror.md`).

When changing how Pokémon data is fetched, work through this service — never `fetch` PokéAPI directly from components. If you add new static data, regenerate the manifest via the `data:cache` scripts.

**The other baked datasets** (Smogon sets, usage, tournaments, mega stones, move types, gyms…) load through **`src/services/staticData.js`**: `useStaticData(file)` in components, `loadStaticData(file)` elsewhere — one request per file per session, shared by every caller. Never `fetch` a `public/data` file in a hook's own effect: a hook runs per mounted component, and the Competitive tab once asked for `mega-stones.json` 36 times and dropped the PWA's connection (`docs/wounds.md`, 2026-10-23). `src/services/staticData.guard.test.js` fails if it comes back.

### Firestore data model
All documents are namespaced under `artifacts/${appId}/` (`appId` from `VITE_APP_ID`, default `pokemonTeamBuilder`):
- `users/{userId}/teams`, `users/{userId}/quizRuns` — per-user private data.
- `public/data/teams`, `public/data/forumTopics/{topicId}/messages` — shared/forum content.

Leaving a session (sign out, account deleted) goes through `leaveSession()` in `useAuthStore`: it shows the full-screen `SessionTransition`, waits for the work, **erases the trainer from Web Storage (`src/utils/sessionWipe.js` — everything but the device settings in `DEVICE_KEYS`) and reloads Home**, so the guest that follows inherits nothing (2026-11-05: it used to keep the streak and post under the old name). A new localStorage key is the trainer's by default; add it to `DEVICE_KEYS` only if it describes the device (look, language, sound, consent) — never sign out from a component with a bare `signOut(auth)`. The account dialogs (sign in, change password, delete) share `src/components/modals/auth/AuthDialogShell.jsx`, one accent token per dialog (`src/styles/auth-dialog.css`).

Account deletion (Profile → Conta → Excluir conta) erases the user's data client-side via `src/services/accountDeletion.js`. **A new collection under `users/{uid}/` must be added to its `USER_COLLECTIONS`**, or deleting an account leaves it behind.

### i18n
Custom, no library. All copy lives in **`src/constants/translations/en.js` and `pt.js`** — add every new key to both (`src/i18n/catalog.guard.test.js` fails if Portuguese misses one); `useLanguageStore` holds the active language and `useTranslation()` (`src/hooks/`) resolves keys. **The browser downloads only the visitor's language** (2026-11-04: both tables in the entry were ~90 KB gz): `src/i18n/catalog.js` loads it before the first render (`main.jsx`) and before `setLanguage` switches, `scripts/lib/i18nPreload.mjs` starts that download from `index.html`, and `vite.config.js` aliases `translateCore.js` to `translateClient.js` in the browser build. `src/constants/translations.js` aggregates both for `api/` and the tests only — **never import it, or one language file, from browser code** (the guard test fails).

### Analytics and shared teams (`docs/modules/analytics.md`)
`track(name, params)` from `src/services/analytics.js` (Firebase/GA4, loaded after the page in its own chunk, never for crawlers, and **only after the visitor accepts the cookie banner** — `ConsentBanner` / `utils/analyticsConsent.js`, LGPD; never add a tracker outside that gate) — keep event names stable, the funnel table lists them. A shared team is a page, **`/t/:id`** (`SharedTeamView`), that unfurls with an image drawn by **`api/og.js`** (satori + resvg-wasm; any failure is a 302 to `/og-image.png`). **Every page has its own card** since 2026-11-16 — one frame in `api/_lib/ogImage.js`, chosen in `seoPages.js` `pageMeta`; a new indexable page needs a `PAGE_CARDS` entry (a test fails without it), and `npm run og:images` redraws the static default (`docs/modules/seo_and_landing.md`, "Link previews"). The same endpoint draws a shared PokéPuzzle / Champion Challenge result from the link's `?r=` code (`src/utils/resultShareCode.js` — never the answer, never free text). Endpoints: 9 of 12.

### Serverless email (`api/send-admin-reply.js`)
Vercel function that lets admins reply to feedback. Delegates JWT verification to `verifyCaller()` in `api/_lib/serverAuth.js` (JWKS against Google's public keys), requires `caller.isAdmin === true` (Firebase Custom Claim `admin === true && email_verified === true`), then sends mail with `nodemailer`. No admin email allowlist is hardcoded.

### Serverless battle resolver (`api/battle-turn.js`)
The authority on async battles — `@pkmn/sim` runs here and never ships to the browser. Every call replays the battle from its stored seed + choice history, so only those two things are persisted — in one server-only document, `battles/{id}/secret/state` (seed, format, teams, history, the pending round; no client rule reaches `secret/*`). Actions: `choose` (default), `begin` (accept + start + publish the opening in one request — the challenger's team came with the challenge) and `forfeit`. A round is resolved by the request that completes it (a claim in the recording transaction), so clients never poll. The screen is the Champion Challenge's console (`docs/modules/friend_battles.md`). Shared helpers live in `api/_lib/`: `serverAuth.js` (token verification, admin Firestore), `battleResolver.js` (the sim), `battleNotify.js`/`mailer.js` (turn nudges), `runtimeGuards.js`.

Three rules this code exists to enforce, all learned the hard way (`docs/wounds.md`, 2026-07-27):
- **Never assume a round needs both players.** The sim prompts one side alone after a faint; who owes a move comes from `awaitingChoiceFrom` on the battle doc, via `sidesOwingChoice()`.
- **Never leave a promise unawaited in `api/`.** An unhandled rejection kills the function process, and Vercel reports that as an opaque `FUNCTION_INVOCATION_FAILED` 500 that no `catch` in this code can turn into a useful message. `runtimeGuards.js` is the net; awaiting properly is the fix.
- **Keep `battle-turn.js`'s static imports to builtins and dependency-free local modules.** A top-level import runs during the platform's init phase, where nothing can catch it. `firebase-admin`, `@pkmn/sim` and friends load via the memoised `loadDeps()` inside the handler, so a failure returns JSON naming the module instead of killing the process. `api/battle-turn.deps.test.js` fails if that's undone.

**Function-count trap:** Vercel makes a serverless function out of **every** file
under `api/`, and the Hobby plan allows **12 per deployment**. The shared helpers
therefore live in `api/_lib/` — a leading underscore is what keeps a file from
becoming an endpoint. Never rename that directory back, and count the endpoints
before adding one (`find api -name '*.js' ! -name '*.test.js' ! -path 'api/_lib/*'`).

**Dependency trap:** Vercel's function loader does **not** support `require(esm)`, but local Node ≥22.12 does — so a CommonJS package requiring an ESM-only one loads fine here and kills the function there (`ERR_REQUIRE_ESM`, exit 1, no stack). This is why `package.json` has an `overrides` entry pinning `jwks-rsa`'s `jose` to v5. Before adding or upgrading anything under `api/`, check it with `node --no-experimental-require-module -e "require('<pkg>')"`; `api/_lib/dependencies.test.js` automates that for the known-fragile paths.

**The Champion Challenge (`api/challenge.js`, `api/_lib/challenge/`, `api/_lib/ai/`)** is the
single-player sibling: the daily battle against a Cynthia AI. It uses the
**synchronous** `Battle` API (no streams, no timers), replays from seed + choices
like PvP, and its AI decides on a snapshot taken before the player's choice. Two
sim traps it documents: `battle.toJSON()` returns the `log` **by reference** (clone
through `engine.snapshot()` / `ai/fog.js`, never a raw `fromJSON(toJSON())`), and
`gen9customgame` is a debug format that shows exact HP to both sides. Read
`docs/modules/daily_challenge.md` before touching it; `npm run ai:arena` after any
AI change.

**Mega Evolution and effects (both battle types):** the choice is `move N mega`
(the menu's MEGA switch, from the request's `canMegaEvo`). No Showdown validator
runs here, so a battle-only forme saved as the species starts as its base
(`toStartingForme` in `api/_lib/battleResolver.js`). PvP does this only before the
first published line, because a published battle must replay exactly as shown.
Any reader keyed by species must follow `detailschange`, including the sim's
`[silent]` revert on a faint (`src/utils/megaEvolution.test.js`). Tera and Z-Moves
(2026-11-09) ride the same switch (`move N terastallize` / `move N zmove`,
`gimmickOf` in `useBattleCommands`) — the player's only, never the champion's
(`ai/options.js`); Dynamax is impossible outside Gen 8. Impact moments
get the anime flare (`ds/DsFlare.jsx`, chosen in `src/utils/battleFlare.js`),
drawn with the Web Animations API, not new route CSS.

Two unauthenticated probes, in order, when battles misbehave in production:
- `GET /api/battle-turn?ping=1` — answers before loading anything. JSON means the function starts at all; another `FUNCTION_INVOCATION_FAILED` means the fault is the deployment or platform config, not this code.
- `GET /api/battle-turn` — full self-check: dependency load, credentials (shape only, never contents), a Firestore round-trip, and a real two-Pokémon sim run.

### Notifications (`src/services/pushNotifications.js`, `api/_lib/webPush.js`)

Four channels, one switch (`useNotificationSettings`): a **toast** for a visible
tab, an **OS notification** for a backgrounded one, **Web Push** for an app that
is closed, and the "your turn" **email**. `public/push-sw.js` is pulled into the
generated worker via `workbox.importScripts` — never register a second service
worker. Subscriptions live at `artifacts/{appId}/users/{uid}/pushSubscriptions`
with `lang`/`topics` denormalised so the daily cron is one collection-group
query. Needs `VITE_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` (`npm run push:keys`);
without them the in-app half still works.

Three rules, all of them bugs that happened (`docs/wounds.md`, 2026-09-21) —
`docs/modules/notifications.md` has the rest:
- **Never diff a Firestore listener's output before it has answered.**
  `battles: []` also means "not asked yet"; `hasLoadedBattles` is the difference,
  and ignoring it fired one banner per waiting battle on every app open.
- **Several events of one kind collapse into one tray entry** via a shared tag
  (`ptb-battles`, `ptb-daily`, `ptb-challenge`), counted in the worker.
- **Request permission only from a click, and show through the worker.** iOS
  rejects a prompt with no user gesture, has no `Notification` constructor, and
  has no push at all until the PWA is installed (`needsIosInstall()`).

## Config & environment

- All client config is via `VITE_*` env vars read in `src/constants/firebase.js` (Firebase config, `VITE_APP_ID`, `VITE_POKEAPI_BASE_URL`, `VITE_ADMIN_EMAIL_ENDPOINT`). `.env` lists the required keys.
- **Admin & special role authorization** is server-signed via **Firebase Auth Custom Claims** (`admin`, `devFriend`, `roleVersion`), provisioned with `scripts/set-admin-claim.mjs` and `scripts/set-dev-friend.mjs`. Never hardcode admin emails or `VITE_ADMIN_EMAILS`. Real-time cross-device updates ride on server-only `artifacts/{appId}/authMeta/{uid}` (`allow write: if false;`) + `onIdTokenChanged` in `useAuthStore.js`, while `src/utils/sessionRegistry.js` tears down active listeners synchronously on sign-out and syncs logout across tabs via `BroadcastChannel`. Public role crests (`publicProfiles/{uid}.specialBadge`, protected in `firestore.rules`) render via `<SpecialRoleBadge />`.
- PWA via `vite-plugin-pwa` (`registerType: 'prompt'` — the user is *asked* before an update is applied; runtime caching for sprites). Fonts are served from the site itself (`src/styles/fonts.css`, preloaded by `scripts/lib/fontPreload.mjs`) — never add a Google Fonts `<link>` back; it was the render-blocking resource of the 2026-10-30 SEO report. Sprites load from `raw.githubusercontent.com` (`src/utils/pokemonSprites.js`).
- **The update prompt lives in `src/hooks/useAppUpdate.js`, and nothing else may open it or reload for it.** The generated `sw.js` answers every navigation from its precached `index.html`, so `window.location.reload()` re-serves the build the user is already on — only a handover to the waiting worker (skipWaiting → controllerchange), or unregistering first, actually lands on a new deploy. Detection is the service worker's `registration.update()`, polled while the tab is visible; the `index.html` poll in the same hook is a fallback for pages with no service worker. Adding a second detector re-opens the 2026-09-14 wound (two prompts per release, the first click dead).
- **Hand-written `:hover` is gated by the build** — `scripts/lib/postcssHoverGate.mjs` (in `postcss.config.js`, after Tailwind) wraps every `:hover` in `(hover: hover) and (pointer: fine)` and copies its fills/colours to `:active` for touch. Write hover normally; don't gate it by hand. Tailwind theme colours are `themeColor()` functions so opacity modifiers (`bg-primary/15`) actually compile.
- **Dialogs:** `.modal-scrim` > `.modal-panel` with `ref={useModalA11y(onClose)}` (a callback ref). The hook owns Escape, focus, drag-to-dismiss on phones (below 640px every panel is a sheet) and the exit animation. Don't hand-roll any of those.
- **Design system v2 primitives** (`src/styles/interactions.css`, 2026-09-24): `<Switch>` for any yes/no setting, `<Loader>` for any loading state, `<RollingNumber>` for a figure the user is changing, `useShinyBurst` for a reward the user's own click earned, `confirmAction()` (never `window.confirm`) before something irreversible, and an undo toast for anything reversible. `.segmented` / `.tabs` indicators travel via CSS anchor positioning — keep items as direct children of the track. **A theme picked by the user goes through `chooseTheme()` (`src/store/themeChoice.js`)** — it applies, animates and saves to the account; calling `changeTheme` from a control skips the save and the next sign-in reverts it.
- Styling: Tailwind (`tailwind.config.js`) plus per-view CSS files in `src/styles/`. Theming is multi-theme (`src/constants/theme.js` `THEME_META`) driven by `useThemeStore`; `PATCH_NOTES_VERSION` there gates the patch-notes modal. **Every release's patch notes ask for donations** (the `buy-me-a-coffee` note in the current release of `src/constants/patchNotes.js` — Enzo's fixed rule, 2026-11-11; a test fails without it; `docs/modules/components.md` → PatchNotesModal).

## Agent knowledge base

`docs/` is a modular knowledge base maintained for AI agents (`docs/index.md` is the root map, `docs/modules/*.md` hold topic detail). Consult `docs/index.md` for deeper context before large changes, and keep that documentation modular (no single bloated file).

- **`docs/agent_directives.md`** — strict protocol: if a change breaks the app or Enzo corrects you, revert if unbootable, ask for intent, then record the lesson.
- **`docs/wounds.md`** — the project's running log of fixed bugs, root causes, and dispatterns-to-avoid, plus a backlog of proposed improvements. **Read it before non-trivial work** to avoid re-introducing solved problems. Append to it via the `/log-wound` skill (`.claude/skills/log-wound/`) whenever you fix a bug or correct a pattern.
- **`/verify-ui` skill** (`.claude/skills/verify-ui/`) — the evidence a UI claim needs before it is made: gates (tests, build, lint delta against the recorded baseline, drift audits) and the headless-Edge browser pass at 1440/390 × dark/light, with mid-animation frames and CDP touch gestures.
- **`/app-screens` skill** (`.claude/skills/app-screens/`) — **read before restructuring any phone screen.** The market's app grammar (splash, welcome, sign-in, the greeting Home, week strip, hero of the day, party row, rails, streak sheet, label-on-active dock) taken apart from Enzo's 2026-11-09 references and rebuilt in our material, with the files that implement each recipe and the fold/thumb audit.
- **`/design-system` skill** (`.claude/skills/design-system/`) — **read before editing any CSS.** Carries the strict spacing grid (every padding/margin/gap resolves to a `--space-*` token — no exceptions), the interaction tokens (`--color-surface-hover/active`, `--color-on-primary`, `--ring-primary`), the never-write-a-raw-colour rule, the never-nest-a-border rule, and the drift-detection commands including an undefined-token audit. The 2026-08-28 wound exists because these were not enforced.
