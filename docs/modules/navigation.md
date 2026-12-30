# Navigation — where Back goes, what a menu remembers, what a failure looks like

Read this before adding a page, a "back" button, a menu or a lazy chunk.
Written 2026-12-30 with the flow pass
([audit](../audits/2026-12-30-continuous-flows.md)).

## The three promises

1. **Back goes where the trainer came from**, at the height they left it, and
   the button says the name of that place.
2. **A menu opens a list as it was left** (search, filters, height). Tapping the
   page they are on goes to its top; tapping again at the top clears the filters.
3. **A page that did not load says so and offers a retry.** "Nothing here",
   "it failed", "no internet" and "loading" are four different screens.

## The trail

| Piece | File | Job |
|---|---|---|
| Rules (pure, tested) | `src/utils/navTrail.js` | the trail by history index, `backStep`, `resumeTarget` |
| Runtime | `src/hooks/useNavTrail.js` | records, restores the height, moves the focus; `ptb:navTrail` in sessionStorage |
| Mount | `src/components/ScrollKeeper.jsx` | once, inside `<main>` in `AppLayout` |
| Names | `src/utils/backNavigation.js` | one table: path → "Voltar aos movimentos" / "Back to moves" |

The app scrolls one element, `.app-shell__content`; `window.scrollTo` does
nothing. The browser restores nothing for us, so `ScrollKeeper` does it.

- **A new page opens at the top** and the focus goes to `#conteudo` (`<main>`),
  unless a dialog is open. Never scroll to the top in a view's own effect.
- **Back restores the height**, and holds it while the page settles (up to 4 s:
  data and sprites still arriving). Any touch, wheel or key lets go of it.
- **A replaced entry** (`navigate(to, { replace: true })`) keeps the height when
  only the query changed.

## Adding things

- **A detail page**: `useSmartBack(fallback, pt, fallbackLabel, { within })`
  from `src/hooks/useEntityNavigate.js`. `fallback` is only for a visit that
  began on this page (a shared link). `within` is for pages that step through
  siblings: `'/pokemon/'` makes Back leave the whole run of Pokémon at once.
- **A new route**: add its name to the table in `backNavigation.js`
  (`backNavigation.test.js` fails for a hub page or a daily game without one).
- **A list worth resuming**: add its path to `RESUMABLE` in `navTrail.js`. Only
  lists: a `?daily=1` or `?topic=` must never be replayed by a menu.
- **A menu entry**: a real `<Link>` with
  `onClick={(event) => menuNavigate(to, event)}` (`useMenuNavigate`).
  Ctrl/⌘-click and middle-click stay with the browser.
- **A lazy page or dialog**: `lazyView(() => import(…))`, never `React.lazy`,
  which keeps a failed download forever. A page is covered by the
  `<LoadBoundary>` around the routes; a dialog goes inside `<LazyLayer>`, whose
  failure is a toast with a retry.
- **A page that loads data**: read `failed` and `retry` from the hook
  (`useStaticData`, `useEntityPageData`, `useReferenceList`, `useUsageStats`…)
  and draw `<LoadError title onRetry>` **before** the empty state. `LoadError`
  tells offline from failed by itself and retries when the signal returns.

## The Pokédex card's address

On desktop, a card of the Pokédex opens at `/pokedex?peek=charizard`
(2026-12-30; `usePokedexPeek`, `utils/pokedexPeek.js`).

- Opening pushes one entry: Back closes the card, Forward reopens it.
- ← and → replace it, so Back never walks the list in reverse. Neither the
  address nor a held key writes to the history faster than Safari accepts.
- Closing steps back when the card was opened in this visit
  (`location.state.peek`), and cleans the address when it came from a link.
- Back from the full page returns to the open card. A menu returns to the list
  without it (`resumeTarget`).
- On a phone the same link opens the Pokémon's page. An unknown name is dropped.
  `?pokemon=` is an older link and still redirects to the full page.

A new dialog that is worth a link follows the same shape: push to open, replace
to step, back to close.

## Dialogs and the system's Back

`useModalA11y` keeps a stack: only the top dialog answers Escape. On Chrome and
Edge it also opens a `CloseWatcher`, so Android's Back closes the dialog instead
of leaving the page. iOS has no such API: there the edge swipe still leaves the
page (known gap).

## A card that is a button and holds buttons

Controls inside `role="button"` are skipped by screen readers. The card is a
plain element with the click handler, and its first child is
`<button className="card-hit" aria-label="…">`: it covers the card, takes the
keyboard, lets the pointer through, and its click bubbles to the card. The card
draws the focus ring with `:has(> .card-hit:focus-visible)`.
