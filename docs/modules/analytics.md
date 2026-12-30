# Product analytics and the share loop (2026-10-21)

Two things the site lacked to grow: **any measurement at all**, and a share that
sells itself. Both shipped together because the second is what the first
measures first.

## Analytics (`src/services/analytics.js`)

- **Google Analytics through the Firebase app**, keyed by the existing
  `VITE_FIREBASE_MEASUREMENT_ID`. No id → every call is a no-op (local, CI,
  GitHub Pages without it). Free, unlimited events, funnels and retention in
  GA4. Vercel Web Analytics was the alternative; its custom events need Pro.
- **Never on the boot path.** `initAnalytics()` (main.jsx, after the first
  render) waits for `load` and idle time, then imports `firebase/analytics`,
  which `vite.config.js` keeps in its own `firebase-analytics` chunk (≈7 KB gz)
  — in the shared `firebase` chunk it would have cost every visitor.
- **Crawlers and headless browsers are never counted** (`utils/crawler.js`, shared with auth, which never signs them up anonymously either). A
  test run in headless Chrome will therefore show no analytics requests; use a
  desktop user agent to see them.
- `track(name, params)` is safe anywhere: events raised before the module
  loads wait in a queue of 50.

### The funnel (event names are stable — GA4 reports key on them)

| Event | Where | Params |
|---|---|---|
| `landing_view` | `HomeEntry`, when the first-visit landing shows | — |
| `landing_cta` | every way out of the landing | `cta`: `hero_build`, `hero_pokedex`, `hero_signin` ("Já tem conta? Entrar" — opens the Primeira Jornada on its account screen since 2026-11-12), `closing_build`, `demo_open_builder`, `feature_<key>`, `play_challenge` / `play_puzzle` / `play_tierlist` ("Jogue hoje", 2026-11-15), `skip` |
| `onboarding_complete` | the Primeira Jornada (`FirstJourney`) reached the persona reveal — the answers are saved there (2026-11-12; before, the `TrainerOnboarding` dialog finishing) | `persona`, `interests` (comma list), `level`, `source`: `landing`, `auto`, `home`, `profile` |
| `onboarding_skip` | the journey closed on a first run with no answers (Pular, Escape) | `step`, `source` |
| `onboarding_account` | an account created or signed into from the journey's account screen | `mode`: `signUp` · `signIn` · `google`, `source` |
| `forum_post` / `forum_reply` | `useForumStore.sendMessage` (2026-11-06) | `kind` (text · team · puzzle · challenge · invite) |
| `forum_react` | a battle-text reaction set | `kind` (super · crit · weak · confused), `target` (post · comment) |
| `forum_answer_accepted` | Pergunte ao Professor: an answer accepted | — |
| `challenge_start` | a Champion run starts (2026-12-19) | `champion`, `board`, `practice`, `rematch` (the result's one-tap rematch), `game_type` (`singles`/`doubles`, F4) |
| `challenge_finish` | any Champion run ends | `champion`, `board`, `game_type`, `result`, `practice`, `turns`, `seals` (how many the win earned), `wait_p50` / `wait_p95` / `waits` (tap → server answer per turn, ms — `utils/battlePace.js`) |
| `challenge_share` | a Champion result posted to the Diário do dia | `champion`, `board` |
| `puzzle_finish` | a PokéPuzzle ends | `mode`, `won`, `guesses`, `hints` |
| `tierlist_export` | a tier list or chart is exported as an image | `template`, `placed` |
| `tierlist_share` | its link is shared or copied | `template`, `placed` |
| `tierlist_remix` | a shared list is copied into the visitor's own board | `template` |
| `tierlist_complete` | the last Pokémon of a list is ranked (2026-11-15) | `template` |
| `tierlist_forum` | a list is posted to the Diário do dia | `template`, `placed` |
| `quiz_daily_start` | the quiz of the day is started | — |
| `quiz_daily_end` | the quiz of the day is closed before every name | `found`, `total` |
| `quiz_forum` | a quiz result is posted to the Diário do dia | `mode` (generation · category), `daily` |
| `receipt_open` | the mascot's receipt is opened (2026-11-17) | `mode` (morning · day), `news` / `played` |
| `receipt_post` | the day's receipt is posted to the Diário | `played` |
| `receipt_share` | the day's receipt leaves as an image | `channel` (`save`, `download`, `instagram`, `instagram_web`, `x`, `x_web`) |
| `wrapped_open` | PokemonBuilder Wrapped's story starts (2026-12-03) | `slides`, `archetype` |
| `wrapped_share` | the year's poster leaves as an image or a link | `channel` (`save`, `download`, `instagram`, `instagram_web`, `x`, `x_web`, `link`), `format` (story · post), `archetype` |
| `island_open` / `island_go` | the island is opened / taken to its game | `kind` (battle · quiz · puzzle · receipt) |
| `mime_ask` | the quiz's mime is asked for (once a run) | `list` |
| `poke_send` | a dozing friend is poked from the meadow | — |
| `strip_post` | a Champion result is posted with the mascot's comic strip | `champion` |
| `puzzle_hint` | a letter hint is taken (2026-11-11) | `mode`, `n` (which hint) |
| `puzzle_share` | a puzzle result posted to the Diário do dia | `channel` |
| `quiz_finish` | a quiz run completed | `mode` (generation · category), `total` |
| `quiz_duel_share` | a quiz duel link shared or copied | `found`, `total` |
| `friend_request` | a friend request sent | — |
| `battle_created` | a friend challenge sent | `mode`, `kind`, `game_type` (`singles`/`doubles`, 2026-12-19) |
| `checkin` | the daily check-in | `streak` |
| `team_first_pokemon` | `useActiveTeamStore.handleAddPokemon` on an empty team | `pokemon_id` |
| `team_saved` | `handleSaveTeam` success | `size` |
| `team_shared` | `shareTeamByData` success | `size` |
| `page_shared` | `useSharePage` (Pokémon page, `/best-teams`) | `page`: the app path |
| `shared_team_view` | `SharedTeamView` loaded a team | `team_id`, `size` |
| `shared_team_import` / `shared_team_build_own` | its two buttons | `team_id` |
| `reminder_offer_view` / `_accept` / `_dismiss` | the "remind me tomorrow" offer after a daily win (`useReminderOffer`) | `topic`: `puzzle` or `challenge` |
| `support_nudge_view` / `_click` | the coffee toast after a Champion battle, a PokéPuzzle or a finished quiz (`services/supportNudge.js`; from the 2nd finish, at most weekly, never after a click) | `source`: `challenge`, `puzzle`, `quiz_generation`, `quiz_category` |
| `team_of_week_open` | the forum's team of the week (`TeamOfTheWeek`) | `kind`: `community` or `tournament` |
| `team_compare_open` | `openTeamCompare` (any shortcut to the team comparison) | `source`: `home`, `team_detail`, `saved_teams`, `builder_recent`, `builder_saved_sheet`, `builder_menu`, `gyms`; `against: 'gym'` when it opens on a gym leader |

Return visits, sessions and countries are GA4's own (no event needed).

**Consent (LGPD, 2026-10-30, Enzo).** GA sets cookies, so it loads only
after the visitor accepts (`src/utils/analyticsConsent.js`, key
`ptb:analyticsConsent`: `'granted'` / `'denied'` / unanswered).
`ConsentBanner` (mounted in AppLayout, never for crawlers or without a
measurement id) asks once; Refuse and Accept are the same button side by side.
The Privacy page has a `<Switch>` to change the answer
(`InfoPageView`'s `ConsentSwitch`, the section flagged `consent: true` in
`content/sitePages.js`).
- Unanswered: `track()` queues in memory (≤ 50), nothing is sent and
  `firebase/analytics` is not even imported. Accept: the module loads and the
  queue flushes. Refuse: the queue is dropped.
- Withdrawn later: `setAnalyticsCollectionEnabled(false)` and the `_ga*`
  cookies are deleted; Accept again turns collection back on.
- Verified in Chrome on the build: 0 GA requests and no cookie before an
  answer or after Refuse; `_ga` + `_ga_<id>` after Accept.
- Everything else the site stores (preferences, the anonymous sign-in, the
  data cache) is needed to work and is not behind the question — the privacy
  policy says so. Never move a new third-party tracker outside this gate.

## The share loop

- **A share is a page now:** `/t/:id` (`SharedTeamView`), localized like every
  route. It previews the six with their sets and the builder's verdict, then
  offers *Import into my builder* (the store's `importTeam`, with undo) or
  *Build my own*. Before, a share was `/builder?team=id`, which replaced the
  recipient's team on open; those links now redirect to the page.
- **It unfurls as itself:** `render-meta` reads the team through Firestore's
  REST API (`api/_lib/sharedTeam.js`, the forumMeta pattern) and titles the card
  with its name and members; `og:image` points at **`api/og.js`**, which draws
  the six (satori → resvg-wasm, Space Grotesk WOFF) at 1200 × 630.
- `api/og.js` keeps its static imports to builtins and local modules (the
  battle-turn rule); any miss is a 302 to `/og-image.png`, never a broken image.
  `vercel.json` ships the wasm and the fonts via `includeFiles`. Endpoint count
  is 9 of the Hobby plan's 12.
- `@vercel/og` was tried first and rejected: importing it aborts the process
  (`ENOENT ./hb.wasm`) — the uncatchable failure CLAUDE.md warns about.
- **Daily results unfurl as the result too (2026-10-24).** The PokéPuzzle and
  Champion Challenge share texts link to `/pokepuzzle?r=…` / `/challenge?r=…`.
  The code (`src/utils/resultShareCode.js`, tested) is the board's c/p/a shape
  or the win's numbers: **never the answer, never free text**, decoded strictly
  (a bad code changes nothing). `render-meta` titles the link from it
  (`resultShareMeta` in `seoPages.js`) and points `og:image` at
  `/api/og?puzzle=…` / `?challenge=…` — the same endpoint, so still 9 of 12.
  `og:url` keeps the `?r=` (Facebook and WhatsApp re-read that page); the
  canonical stays the bare game page, so the variants never get indexed.
- **Pokémon and type pages unfurl as their answer (2026-10-24).** `og:image`
  on `/pokemon/:name`, `/meta/:name` and `/types/:type` is `/api/og?pokemon=id`
  / `?type=fire` (`pokemonCardTree` / `typeCardTree` in `api/_lib/ogImage.js`):
  the Pokémon's types and what it is weak to, or the type's matchups and its
  strongest Pokémon. Both read `pokemon-index.json` (shipped via
  `includeFiles`); an unknown id or type is the usual 302.
- **Sharing leads, symmetric everywhere (2026-10-24, Enzo).** The PokéPuzzle
  result opens with *Publicar no fórum* (primary, full width), then
  *Compartilhar* · *Imagem* side by side, then play again. The builder has
  `TeamShareRow` under Save · Export: *Link* (`copyTeamLink` — publishes `/t/:id`
  and copies it, or the OS sheet on touch), *Imagem* and *Fórum*
  (`/feed?compose=team` opens the composer with the team). The Pokémon page and
  `/best-teams` carry a share button (`useSharePage`).
- **Share as image (`ShareSnippetModal`, 2026-10-24):** the preview comes
  first, then style (Cartas · Pôster) and what the cards show or the poster's
  background; the texts are behind *Editar textos* and redraw once typing
  settles. The footer is one primary (*Compartilhar imagem* on a phone with the
  OS file share, *Baixar imagem* elsewhere) over the builder's three: copy the
  image, copy the link, post to the forum. A copy answers inside its button
  (on a phone the toast stack covers this footer). The image's footer prints
  the team's `/t/:id` address, not the repository.
