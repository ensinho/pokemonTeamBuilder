# Components

> **Creative direction (Enzo, 2026-11-05):** the trainer-profile onboarding's creativity — a scene that answers the user, Pokémon's own devices (evolution lines, silhouettes, type colours, artwork) as the UI language — is the standard from now on, "definitivamente". Read [creative_direction.md](./creative_direction.md) before designing any new screen.

Shared UI building blocks live in `src/components/`. Views use these — components do not import views. Modals are a separate sub-directory (`src/components/modals/`).

---

## Shared Components

### PokemonCard
**File:** `src/components/PokemonCard.jsx`  
**Style:** `src/styles/pokemon-card.css`

The grid card used in Pokédex, favorites, team builder picker, and generator. Props: `pokemon`, `onClick`, `onFavorite`, `isFavorite`, `isInTeam`. Shows sprite (via `Sprite`), name, type badges (via `TypeBadge`), and a hover overlay with quick-add or favorite toggle.

Card size adapts via a `size` prop: `sm`, `md` (default), `lg`.

---

### TypeChip — the standard type chip
**File:** `src/components/TypeChip.jsx` · **Style:** `.type-chip` in `src/index.css`

**This is how a Pokémon type is shown when it is read rather than counted** — detail
screens, matchup lists, move rows, anywhere the type has a label. Icon + label in a
pill **outlined and tinted in that type's own canonical colour**:

```jsx
<TypeChip type="ground" />            {/* md — the default */}
<TypeChip type="electric" size="sm" /> {/* dense rows, e.g. a move list */}
```

The colour is passed down as the `--type-chip` custom property and **mixed into theme
tokens** in `index.css` — never used raw:

| Part | Value |
|---|---|
| border | `color-mix(… var(--type-chip) 45%, transparent)` |
| background | `color-mix(… var(--type-chip) 14%, transparent)` |
| label | `color-mix(… var(--type-chip) 45%, var(--color-fg))` |

The label mix is **measured, not chosen**: mixing toward `--color-fg` darkens the label
on the light themes and lightens it on the dark ones, and at 45% the worst of the 18
types clears 4.5:1 in all six themes (at 70% `electric` scored 2.78:1 on `light`). Hue
identity is carried by the icon and the tint, so the label only has to be readable.
Reuse the same three mixes for any other canon-coloured chip (the game-version pills in
`pokemon-detail-mobile.css` do).

### TypeBadge
**File:** `src/components/TypeBadge.jsx`

The older **solid-fill** badge: type colour as background, white/dark text, ALL CAPS,
no icon. It is still the right thing in dense grids where the type is a marker to be
counted at a glance (Pokémon cards, team slots), and it is what most of the app still
uses — see the backlog entry in `docs/wounds.md` for the conversion.

**New work uses `TypeChip`.** Either way, do not hardcode type colours in JSX — they
come from `typeColors` in `src/constants/types.js`.

---

### StatBar
**File:** `src/components/StatBar.jsx`

Horizontal bar showing a base stat value (0–255). Props: `label`, `value`, `max` (default 255). Bar fill color maps to the stat name (HP=green, Attack=red, Defense=blue, etc.) and uses CSS custom properties for theme adaptation.

---

### Sprite
**File:** `src/components/Sprite.jsx`

Wrapper around Pokémon sprite images. Handles:
- URL resolution via `getPokemonFrontSpriteUrl` (from `src/utils/pokemonSprites.js`)
- Loading state with `.skeleton` shimmer placeholder
- Fade-in animation via `.sprite-fade` on load
- `image-rendering: pixelated` for crisp upscaling (`.sprite-img` class)
- Shiny variant toggle

Props: `pokemonId`, `size`, `shiny`, `className`.

---

### SkeletonCard
**File:** `src/components/SkeletonCard.jsx`

Placeholder card shown while the Pokémon list is loading. Uses the `.skeleton` shimmer class. Matches `PokemonCard` dimensions so layout does not shift on load.

---

### EmptyState
**File:** `src/components/EmptyState.jsx`

Generic empty state block. Props: `icon`, `title`, `description`, `action` (optional CTA button config). Used consistently across filtered lists, empty team slots, and no-results states.

---

### TeamIdentitySummary
**File:** `src/components/TeamIdentitySummary.jsx`

Compact summary row of a team: 6 sprite thumbnails + team name + type coverage chips. Used in AllTeamsView cards and HomeView recent-teams strip.

---

### AbilityChip
**File:** `src/components/AbilityChip.jsx`

Chip for displaying a Pokémon ability name. On click, shows a popover with the ability description (fetched via `pokemonDataCache`). Uses `AnchoredPopover` internally.

---

### AnchoredPopover
**File:** `src/components/AnchoredPopover.jsx`

Generic anchored popover/tooltip container. Positions itself relative to a trigger element, handles viewport overflow, and closes on outside click or `Escape`. Used by `AbilityChip` and the analysis panel.

---

### PageGuide
**File:** `src/components/PageGuide.jsx`

Contextual help tooltip system. `pageGuideTips` is a map of route → tip array. Shown as a floating "?" button per view. Cycles through tips with prev/next controls. Content is translated via `useTranslation`.

---

### FooterFeedback
**File:** `src/components/FooterFeedback.jsx`

Like counter, "Have a suggestion?" form (submits to Firestore) and fan disclaimer. Two variants: `footer` (default — pills in the desktop page footer) and `drawer` (three `app-shell__nav-link` rows rendered as `<li>`s inside `DrawerAboutSection`, like count as a trailing value). Below 1024px the footer is hidden and only the drawer variant renders, inside the Mais sheet (`MobileMoreSheet`). Both dialogs are `createPortal`ed to `<body>` — the sheet moves with `transform`, which would otherwise become the containing block for their `position: fixed` and trap them inside it.

---

### SidebarAccountMenu
**File:** `src/components/SidebarAccountMenu.jsx`

Account section at the bottom of the sidebar. Shows: greeting Pokémon avatar, trainer name/status, streak badge, and action buttons (sign in / profile / sign out). Consumes `useAuthStore`.

The popover is an **account menu, not a settings page** (2026-11-12, Enzo: "não parece muito menu de usuário"): identity (name, badge, level · email) as a plain header, then three hairline-split groups — go (Profile, What's new), set (theme swatches, text size, language EN/PT, Tera switch — each its name left, its control right, one line), leave (Sign out). No caps group headings and no notes; the Tera explanation lives on Profile → Preferences. The phone's gear menu (`variant="header"`) stays three rows: identity → profile, the swatches, sign out. Both draw the swatches through one `ThemeSwatches` (moon + dark family, sun + light family). Desktop popover ~370px tall (was ~830).

---

### Forum message attachments
**Files:** `src/components/BattleInviteCard.jsx`, `src/components/PuzzleShareCard.jsx`

A forum message can carry three things besides text, all passed through
`sendMessage(topicId, text, team, replyTo, attachments)` — one named bag rather
than a growing tail of positional arguments:

| Attachment | Card | Shape |
|---|---|---|
| `sharedTeam` | inline in `FeedView` | the serialized roster |
| `battleInvite` | `BattleInviteCard` | **a pointer** (`battleId`), so the card reads the live battle and everyone sees it claimed |
| `sharedPuzzle` | `PuzzleShareCard` | a finished PokéPuzzle board from `utils/pokePuzzleShare` (with `hints`, the letter hints taken, shown as a 💡 badge — 2026-11-11) |

All three reuse the `forum-team-share-card` shell, so a thread keeps one visual
language for "somebody attached something".

**The puzzle share must never carry the answer.** The daily puzzle is the same
for everyone, so `buildPuzzleShare` takes the target and returns only per-letter
statuses (`'c'`/`'p'`/`'a'` per row) — no target, no guesses, since for a win a
guess *is* the answer. A test asserts the payload contains neither. The card
renders those codes as tiles using the same tokens as the game's own board
(`--color-success` / `--color-warning` / `--color-border`), restated in
`forum-view.css` because `pokepuzzle-view.css` is not loaded on the feed.

### PatchNotesModal + the release ledger
**Files:** `src/components/modals/PatchNotesModal.jsx`, `src/constants/patchNotes.js`

Releases live in **`constants/patchNotes.js`** as data — `RELEASES`, newest first,
each `{ version, month: 'YYYY-MM', notes: [{ key, title, … }] }`. The modal renders
the first entry in full (icon, illustration, CTA) and the rest as a collapsed
history, so an announcement can be re-read after it is dismissed.

**Shipping a release:**
1. Bump `PATCH_NOTES_VERSION` in `constants/theme.js` — that constant gates the
   modal *and* supplies the ledger's first version, so the two cannot disagree.
2. Push the previous release down the ledger, keeping only its note **titles**
   (history rows are titles; descriptions and illustrations belong to the current
   release only). Its title keys must stay in `translations.js`.
3. Add the new notes with `icon` and `visual` names, resolved to components by
   `NOTE_ICONS` / `NOTE_VISUALS` in the modal — the ledger stays JSX-free so it
   can be unit-tested.
   A note is a button to a `path`, one outbound link (`href`, the centred
   donation card) or a box of several (`links`, 1.22.0's social profiles —
   the list is `SOCIAL_LINKS` in `constants/social.js`, which also feeds the
   footer, the drawer's About section, the About page and the JSON-LD `sameAs`).
4. Dates are formatted from `month` per language (`formatReleaseMonth`), so a
   release never needs new date copy.
5. **Every release asks for donations — a fixed rule (Enzo, 2026-11-11).** The
   current release always carries the Buy Me a Coffee note
   (`key: 'buy-me-a-coffee'`, `href: SUPPORT_URL`, `patchNotes.supportShort` as a
   side note or `supportBody` when featured). It takes one of the three side
   slots; `patchNotes.test.js` fails without it. **It keeps the cup and the
   purple button** (Enzo, 2026-11-17): alone beside the featured note it takes
   that centred form by itself; beside other notes, mark it `prominent: true`
   so it does not shrink to a quiet row. A featured `visual` fills its cover
   (`h-full`, with a `min-h`) — a fixed height leaves a dark band under it
   when the side column is taller (1.28.0's first build).

`patchNotes.test.js` guards the invariants: head version equals
`PATCH_NOTES_VERSION`, versions descend, none repeat, every release has a month
and notes, the current release carries the illustration data and the donation note.

**Reopening:** the version button (`app-shell__footer-version` — in the page
footer on desktop and as the "What's new" row of the Mais sheet's About section on phones; the only entry point a guest
can reach) and the account menu's "What's new" item, all wired to
`handleOpenPatchNotes` in `AppLayout`.

### ShellNavGroup
**File:** `src/components/ShellNavGroup.jsx`

One labelled section of the sidebar navigation.

**Since 2026-10-17 (Enzo) the rail's sections do not fold.** Every destination is listed under a quiet heading (`.app-shell__nav-group-heading`: 12px, muted, 500, the rows' inset) — easier to scan than a section you first have to open. Called without `onToggle`, the component renders that heading + list; the foldable shape (chevron header, animated panel) survives only for the phone drawer's About section (`DrawerAboutSection`), which keeps its own local open state. On the icon rail it renders **no header at all** — just the bare list carrying its name on `aria-label`.

**Hubs (2026-11-09, Enzo: "reduzir quantidade de abas").** Related pages share one rail/Mais entry: **Biblioteca** (`/moves`, `/abilities`, `/items`), **Meta e torneios** (`/meta`, `/best-teams`, `/tournaments`), and since 2026-11-10 **Ferramentas** (`/damage-calculator`, `/speed-tiers`) and **Batalhas e amigos** (`/battles`, `/friends`, in Jogos — its badge is both counts; the Community section is gone). "Apoie o projeto" stays in the rail on every page (Enzo, 2026-11-10 — removed and restored the same day) and, on phones, shares the Mais sheet's top row with the Champion Challenge as a quiet tile (`quiet` + `href` items in `MobileMoreSheet`), so it is visible without opening "Sobre"; the forum's Feedback room has its card too (`ForumSupportCard`). `src/constants/navHubs.js` lists them; the entry carries `members` (it is active on any of them) and `<HubSwitch>` (a `.segmented` of real links) renders above the routes on each hub's list page — never on `/moves/:name` and other details. The routes stay (each is indexed); the global search still lists every page through `hubPages` in `searchDestinations`. A new page that belongs to a hub joins `NAV_HUBS`, not the rail.

**The hub bar (2026-11-12, Enzo: "mover a barra de pesquisa… dividir a mesma linha com os seletores… coeso, simétrico e harmônico").** `<HubSwitch>` draws a row, `.hub-bar`: the switcher on the left and an empty slot (`.hub-bar__slot`) on the right. A hub page hands its toolbar to `<HubSlot>` (same file), which portals it into that slot, so the page's search sits on the switcher's row instead of on a row of its own under half an empty one. On a desktop every control in the row is one height (`--control-h-md`) and one shape (the fields take `--radius-full`, like the segmented track); below 1024px the slot drops under the switcher, full width. Outside a hub, `<HubSlot>` renders in place. Today: Moves, Abilities and Items hand over their whole `.ref-toolbar` (search, filters, count); Speed tiers and Tournament teams hand over the search only (the spread and generation stay by the list they reorder). **The rule:** a hub page's search goes through `<HubSlot>`, never on a row of its own under the switcher; a filter that changes what the list *is* (a second segmented, a format picker) stays with the list. Search fields use the shared `.team-builder-search-wrap` markup (Tournaments' own `.trn-search-*` was removed).

Fitting the full list: on a desktop up to 1200px tall the expanded rail tightens itself — rows at `1.75rem`, a step less between sections, and the rail's guest card down to its title and two side-by-side buttons (`auth-dialog.css`). That keeps all of it on screen from 900px tall up; below that the nav scrolls. The old two-open cap (`openNavGroups`, `ptb-sidebar-open-groups`) is gone; the stale localStorage key is harmless.

Section labels and nav rows share one inline inset, `--app-shell-row-inset` on `.app-shell`, so the label's first letter lands on the same left edge as the icons under it at every breakpoint. Change it there, never per-rule.

### TextSizeControl
**File:** `src/components/TextSizeControl.jsx`

A− / percentage / A+ stepper for the interface scale (`useThemeStore.uiScale`). Two variants: `menu` (account popover, full width) and `compact` (desktop page footer). Below 1024px the footer is hidden and the Mais sheet's About section renders an `inline` variant (no box — the row is the container) — together these are the only places a signed-out visitor can reach it. The percentage doubles as the reset to 100%.

### icons.jsx
**File:** `src/components/icons.jsx`

Hand-built SVG icon components for the project. Each export is a React component accepting `size`, `className`, and standard SVG props. Use these before reaching for `lucide-react`.

Current icons: `GithubIcon`, `LinkedinIcon`, `CloseIcon`, `CollapseLeftIcon`, `CollapseRightIcon`, `DownloadIcon`, `MenuIcon`, `PokeballIcon`, `SavedTeamsIcon`, `StarsIcon`, `SwordsIcon`, `DiceIcon`, `HomeIcon`, `SunIcon`, `MoonIcon`, `AccountIcon`, `ChartColumnIcon`, `SuccessIcon`, `PuzzleIcon`, `ForumIcon`, and more.

---

### Design system v2 primitives (2026-09-24)

Built once so no view draws its own again (see `docs/wounds.md`, 2026-09-24). CSS in
`src/styles/interactions.css`.

- **`Switch`** (`src/components/Switch.jsx`) — the one on/off control:
  `role="switch"` button, `aria-labelledby`/`aria-describedby` wired from `label` /
  `description`. `variant="row"` is a settings line (words left, switch right,
  hairline between stacked rows), `size="sm"` for dense rows, `tone` sets the "on"
  colour (the damage calculator passes each side's colour). Used by Profile
  (notifications, Tera), the account menu (Tera), the Pokémon editor (Shiny) and
  the damage calculator.
- **`Loader`** (`src/components/Loader.jsx`) — the Poké Ball capture wobble.
  `size` xs/sm/md/lg (lg takes the primary colour), `label` (visible) or an
  sr-only "Loading…", `block` to centre it in a padded block. `className="loader--inherit"`
  inside a filled button. Replaced every CSS ring and spun Poké Ball.
- **`RollingNumber`** (`src/components/RollingNumber.jsx`, logic in
  `utils/rollingDigits.js`) — odometer digits keyed from the right; renders its
  first value still. The editor's "EVs remaining".
- **`useShinyBurst`** (`src/hooks/useShinyBurst.js` + `components/ShinyBurst.jsx`) —
  `{ burst, isBursting, fire }`. Fire from the click; render `burst` inside a
  positioned control; add `is-bursting` so its SVG pops. `--burst-scale` shortens
  the flight inside a clipping card. No-op under reduced motion.
- **`ThemeToggle`** (`src/components/ThemeToggle.jsx`) — the header's animated
  sun ⇄ moon (toggles.dev "Classic", MIT); flips to the theme's pair
  (`THEME_PAIRS`) through `store/themeChoice.js`.
- **`confirmAction()` + `ConfirmHost`** (`src/store/useConfirmStore.js`,
  `components/modals/ConfirmHost.jsx`, mounted once in AppLayout) —
  `if (await confirmAction({ title, message, confirmText }))`. Replaced every
  `window.confirm`.
- **Toast swipe** — `ToastStack`'s `useSwipeToDismiss`: touch/pen drags a toast
  sideways; `shouldDismissSwipe` (`utils/sheetDismiss.js`) decides, with the same
  fraction/flick rule as the sheets.

### DecryptText — the PokéPuzzle reveal (2026-09-24)
**Files:** `src/components/DecryptText.jsx`, `src/utils/decrypt.js` (+ test)

A name that decrypts into place: random letters resolving left to right over
450–900ms (scaled to the name), punctuation fixed from the first frame, unresolved
letters muted (`.decrypt-text__noise`). `play` must come from the user's own act —
`PokePuzzleView` sets `solvedNow` at its two winning-guess branches and clears it
when the target changes, so reopening a solved day shows the name still. The display
face is mono, so the scramble never changes the line's width; screen readers get the
real text.

### Hero transition — card → detail (2026-09-24)
**Files:** `src/utils/heroTransition.js`, `src/components/Sprite.jsx` (`heroTarget`), `src/styles/interactions.css`

`navigateWithHero(navigate, to, options, sourceElement)` opens a Pokémon with its
sprite flying from the card into the detail hero: a same-document View Transition
where the source (`[data-hero-source={id}]` on `PokemonCard` and the phone Pokédex
card) is named `pokemon-hero` in the old snapshot and the destination
(`<Sprite heroTarget>` on the phone screen, `data-vt-hero` on the desktop panel)
in the new one, scoped by `html[data-hero-transition]`. The update waits up to
450ms (timers — rAF does not run during a view transition's update) for the hero
to exist; the phone hero paints from the index entry at once, the desktop panel's
waits for the detail record, so a slow desktop load degrades to a cross-fade.
Plain `navigate` with no View Transitions or under reduced motion.

### HeaderCrumb, PartyPips, `.type-platform` — the taste pass's shared pieces (2026-11-12)
**Files:** `src/components/HeaderCrumb.jsx`, `src/components/PartyPips.jsx`, `src/index.css` (`.party-pips`, `.type-platform`, `.segmented--quiet`), `src/utils/navHue.js`

- **`<HeaderCrumb section currentPage onIntent>`** — the desktop header's section word is a button that opens that rail group's pages (`role="menu"`, arrows/Home/End, Escape returns the focus, a route change closes it). It takes the rail's own group object from `navigationGroups`, so labels, icons, badges and tones are never restated. AppLayout renders it only off phones and only for pages inside a section.
- **`<PartyPips team | count>`** — a team's size as six pips, each filled one in its member's first type. The builder's name row, the builder guide's roster and the forum composer's attached team use it; anything that would write "3/6" should.
- **`.type-platform`** — wrapper class that stands a sprite on its type's oval (`--card-type`), the same rule as the Pokémon card's. The meta ranking and the phone picker use it.
- **`--nav-hue`** now also tones the Mais sheet's tiles (`MobileMoreSheet`) and the search's page rows (`CommandPalette`).

The rules behind them are in the `/design-system` skill, "Taste pass".

### Gyms, Quiz and PokéPuzzle — the 2026-11-12 redesigns

**Gyms (`views/GymsView.jsx`, `styles/gyms-view.css`) — a route and a stage.** One row per leader on the left (type, team size, ace level), the chosen leader on the right: portrait, team on `.type-platform`, level as a figure, types as icons, what to bring against the type (from `typeChart`). On a phone the route is a strip of portraits. "Mark as beaten" toggles the badge in **the Badge Case the Home already keeps** (`utils/badgeCase.js`, `setBadgeCase`) — never a second store — and the stage opens on `nextLeader()`. Since the same day (Enzo: "exibir as informações logo, sem ter que clicar") each member's card carries its whole kit — moves tinted by type, ability, item — and the `LeaderTeamModal` is gone. Above the team sits the guide: the ace's level and **what to bring** (`utils/gymGuide.js` `teamCounters`: the types that hit the most members super effectively, 4× before 2×). Previous / next buttons step through the leaders.

**Quiz (`views/GenerationQuizView.jsx`, `utils/quizProgress.js` + test) — regions, stars, modes.** The picker shows each generation as a region: starters (the PokéPuzzle silhouette until it is played), the bar of the best mark, three stars at 50/80/100% — read from `bestFound`, nothing new stored. A run of right answers is a combo (session only). Modes: classic, **Sprint** (60 s) and **Flawless** (ends on the first miss). A mode run is its own run document, `<signature>~<mode>` (`runIdFor`), so it never resets the classic run; its clock and rule are not saved — one found active after a reload goes back to the picker — and History lists classic runs only.

**PokéPuzzle (`pokepuzzle/PuzzleDayPanel.jsx`, `utils/puzzleStandings.js` + test) — Hoje · Semana · Você.** `PuzzleDayPanel` fetches, `PuzzleDayView` draws (pure, so it can be rendered with any numbers). Hoje: the distribution with the trainer's bar said in words (`betterThanShare`) and a podium of friends. Semana: a league among friends, Monday to Sunday, 8 points for the first guess down to 1 — **computed in the browser from the `puzzleDays/{day}/players` rows `api/daily-puzzle.js` already writes**, read only when the tab opens; no endpoint, no new document. Você: the record from the saved days, the week as dots, four medals. Data is one hook for the page, `hooks/usePuzzleDay.js`: a phone draws it as `PuzzleDayPanel` (tabs inside the result card), the desktop as three `PuzzleDayCard`s. **Since 2026-11-12 (Enzo: "dividir a parte de competitivo… para colunas laterais… só o quiz no centro") the ended daily game is three columns on a desktop** (`.has-standings`, `--page-rail-width` · board · 21rem): Você and Semana in the left column (`aside.pokepuzzle-standings`), the board alone in the centre, the result card with Hoje under it on the right — eight guesses, the record, the league and the result in one screen (the row of three under the board made the page scroll). **On a phone** the readings no longer stack in the result card: one row button under the result (`.pokepuzzle-standings-open`) opens `PuzzleStandingsDrawer`, a drawer from the right edge with the tabs, scrolling on its own — not a `.modal-panel`, which would become a bottom sheet below 640px; `useModalA11y` still owns Escape, focus and the exit.

### CommandPalette — global search (2026-09-24)
**Files:** `src/components/CommandPalette.jsx`, `src/styles/command-palette.css`, `src/utils/globalSearch.js` (+ test)

Search anything from anywhere: Pokémon (name or dex number), moves, abilities,
items and every rail destination, all from data already in memory. Opened by
`⌘K` / `Ctrl+K` (toggles), `/` when not typing, the desktop header's field-shaped
pill, or the phone header's glyph; `AppLayout` owns `isSearchOpen`, lazy-loads the
chunk (warmed with the phone prefetch) and passes `destinations` (the rail's items,
deduped). Built on `.modal-scrim` > `.modal-panel` + `useModalA11y`: a palette near
the top on desktop, a **full-height sheet with the field at the top** below 640px
(a bottom sheet would put the field under the keyboard). ARIA combobox + listbox;
arrows walk across groups, Enter opens.

**Quick look in battle (2026-11-11).** While a battle is on screen (the Champion
Challenge's `battle`/`transition` stages, a friend battle's `versus`/`battle`), the
screen calls `useQuickLookMode(active)`, which holds `useQuickLookStore` (a
counter, so one screen leaving never switches off another). In that mode the
palette shows a line saying so, marks Pokémon / move / ability / item rows with a
panel glyph, and Enter opens them in **`QuickLookPanel`** (`src/components/`,
`src/styles/quick-look.css`, lazy, mounted by `AppLayout` while the store's stack
is not empty) instead of navigating. Pages still navigate. The panel is **not a
modal** — no scrim, the battle keeps working and keeps the keyboard; Escape
closes it only from inside (the console owns Escape for VOLTAR). Docked
bottom-right on desktop, over the field at the top on a phone (the bottom screen
holds the commands); it folds to its bar, keeps a back stack (a Pokémon's
abilities open in it), and links the full page in a new tab. Its data is what
the app already ships — `battle-dex.json`, `ability-list.json`, `item-list.json`,
the Pokédex index — resolved by the pure `utils/quickLook.js` (+ test: defences,
a move's coverage, Showdown form ids); a move/ability/item the baked lists lack
falls back to the PokéAPI page loaders. The last battle screen leaving closes it.

Ranking lives in `utils/globalSearch.js` and is tested: exact > prefix (fewer extra
words first, so forms rank under their species and a line keeps dex order) > word
start > all-words-prefix > substring; groups are ordered by their best hit plus a
`boost` (Pokémon 8, Pages 6), so "char" leads with Charmander but "charm" (an exact
move) leads with the move, and "meta" finds the page through its route alias.

### TeamCompareModal (`modals/TeamCompareModal.jsx`, 2026-10-29)

Two saved teams head to head — a dialog, never a page. Anything that shows a saved
team opens it with `openTeamCompare(teamId, source)` (`store/useTeamCompareStore.js`):
the team page's **Compare** button, the "⋯" menu of each team on Home and in My
teams, the builder's saved-team cards and sheet, and the builder's "⋯" while a saved
team is being edited. `AppLayout` lazy-mounts the modal while the store is open; the
right side defaults to the active team, else the newest other one.

The math is `utils/teamMatchup.js` (tested): each member of A against each of B, the
harder hitter wins (best of its saved damaging moves via the battle dex, else its own
types; STAB counts), base Speed breaks ties. The modal shows the verdict, a versus
sheet (rating, super-effective pressure, duels moving first, members without an
answer), the 6×6 duel grid with the picked duel spelled out, and who each side has no
answer to. It says what it ignores (items, abilities, EVs, natures). A new shortcut
passes its own `source` (the `team_compare_open` event, `analytics.md`).

**Against a gym leader (2026-12-30, asked for by users).** The switch at the top changes the other side to a leader of
`gym-leaders.json` (game, then leader); `openGymCompare(teamId, source, { game, leader })` opens it there — the "⋯" of a
saved team and the Gyms page's **Compare with my team**. With no leader named it takes the Badge Case's game and its next
leader. The roster is `gymRivalTeam` (`utils/gymTeam.js`): a random pool is listed whole, so the grid may have nine
columns. A leader is identified by `leaderKey` (order + name), **never by order alone** — Sword and Shield share orders.
`/gyms?game=&leader=` opens the stage on one leader.

### BstTerm (`BstTerm.jsx`, 2026-12-30)

"BST" as a word that opens its meaning (Base Stat Total, with a scale of known Pokémon) on a tap. Use it wherever the
abbreviation is a label; `/methodology` explains it too.

## Quiz Components

### PokemonGenerationQuizCard
**File:** `src/components/PokemonGenerationQuizCard.jsx`

Card shown during a quiz round — displays silhouette or sprite depending on reveal state. Animated flip on correct answer.

### PokemonGenerationQuizAutocomplete
**File:** `src/components/PokemonGenerationQuizAutocomplete.jsx`

Autocomplete input for the quiz answer field. Filters `pokemon-index.json` client-side and shows a dropdown. Debounced. Keyboard navigable.

---

## Composition Conventions

- Components receive data via props — they do not call stores directly unless they are "smart" wrappers (like `SidebarAccountMenu`).
- Shared components never import from `views/` or `modals/` — that would create circular dependencies.
- New shared components belong in `src/components/`. View-specific sub-components that will never be reused belong inline in the view file or as a local component in the same file.
- If a component needs a lot of CSS, create or extend the relevant `src/styles/*.css` file rather than adding a large Tailwind `className` string.

### ShowMoreButton
**File:** `src/components/ShowMoreButton.jsx`

"Show more (N left)" under a list revealed in pages. Pair it with `useProgressiveReveal(total, { initial, step, enabled, resetKey })` (`src/hooks/useProgressiveReveal.js`), which returns `{ limit, remaining, hasMore, showMore }` — render `items.slice(0, limit)`. The math is the pure, tested `getRevealState` (`src/utils/progressiveReveal.js`); `resetKey` is a string (format, sort, search…) that snaps the list back to its first page when what the list *is* changes. Used below `lg` on Meta (12, +24) and Tournaments (4 / 6, +10), gated by `useMediaQuery(maxWidthBelow('lg'))` (`src/hooks/useMediaQuery.js`, a `useSyncExternalStore` over `matchMedia`).

### MobileMoreSheet
**File:** `src/components/MobileMoreSheet.jsx` · `src/styles/more-sheet.css`

What the phone tab bar's "Mais" opens (below `lg` the sidebar is not rendered at all). A `BottomSheet` — so it drags to dismiss, leaves on the exit animation and handles Escape and focus like every sheet — holding the destinations as a **tile grid by section** (four fixed columns on every phone — an auto-fill minimum gave five on a 430px phone — dropping to three through a `more-sheet` container query once the interface scale is stepped up), with the account row on top (`header` prop: "Entrar" for a guest, the profile shortcut once signed in) and the install button plus `DrawerAboutSection` below (`children`). `AppLayout` builds `moreSheetSections` from the rail's `primaryNavItems` and `navigationGroups` minus the tab bar's own keys (one `mobileTabs` definition feeds both — the sheet never repeats the bar), arranged so every block fills its rows (2026-10-18): the pinned extras (Journeys, Forum, My teams) as one row of equal `featured` cards, then **Play** (the rail's Games + Community: Challenge, Quiz, Friends, Battles), Competitive and PokéData — four tiles each. Admin is a nav row under the grid (`moreSheetToolItems`), not a lone tile. A tile shows an item's `shortLabel` when it has one ("Desafio" for the Champion Challenge), with the full name as its accessible name. The current page's tile takes the tinted primary; a pending count rides the icon's corner. It is lazy-loaded (its own chunk) and warmed with the tab destinations at idle (`MOBILE_PREFETCH`). Because it portals to `<body>`, it restates `--app-shell-row-inset`, which the shell's nav rows read. Anything that opens another dialog from inside it closes the sheet first — two layers at `--z-modal` are ordered by the DOM, and a portal opened earlier paints under one opened later.

### DrawerAboutSection
**File:** `src/components/DrawerAboutSection.jsx`

The "About" section of the phone's Mais sheet (`MobileMoreSheet`; it lived in the left drawer until 2026-09-24), phones only, where the site footer is hidden. One more `ShellNavGroup` of the rail, folded by default: like / suggestion / disclaimer rows (`FooterFeedback variant="drawer"`), "What's new" with the version as a trailing value, text size with an `inline` `TextSizeControl`, and a quiet credit line with GitHub/LinkedIn icons. Row parts it adds to the rail: `.app-shell__nav-trailing` (right-edge value), `.app-shell__nav-link--static` (a row that only labels a control), `.is-liked`, `.app-shell__nav-credit`. Its open state is **local**, deliberately outside the rail's persisted, two-slot `openNavGroups` — shared, a section opened on a phone would hold one of the desktop rail's slots without rendering there.


**Builder · recent teams (2026-11-12, Enzo: "não precisa os times ficarem lá embaixo com a rolagem quebrada").** The desktop builder's recent teams were a section under the Pokédex, reached only past a list with its own scroll. They are now a card on the Pokédex header row beside the game cover (`builder/RecentTeams.jsx`, `RecentTeamsCard`): the leads of the last three teams fanned out, the label and the count (below 1280px the fan alone). It opens `RecentTeamsDialog` (a `.modal-panel--2xl`) with the same team cards as fills; editing or comparing a team closes it. The phone builder keeps its saved-teams icon.

**Quiz · region picker (2026-11-12, Enzo: "um pouco maior e mais preenchida… menos cards por linha").** Four regions a row on a desktop (≥1280): nine regions fill two rows and Paldea opens the third, where the marathon ("Todas") takes the other three columns as one wide card — no empty cell. Each region's starters stand on battle platforms in their type colour (`STARTER_TYPES`: grass, fire, water; uncoloured while the region is unplayed, as silhouettes), sized from the card's width with container units (`--starter: min(48cqi, 7.5rem)`), so the same rule fits the phone's 3-up grid, where the marathon is full width under the 3×3. The side panel stretches to the grid's height, its start button on the floor.
