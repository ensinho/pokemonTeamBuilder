# UX audit 2026-12-30 — continuous flows

Enzo asked for journeys where "a pessoa sempre sabe de onde veio, onde está e
para onde vai". Branch `feat/ux-fluxos-continuos`. Driven in headless Edge at
390×844 and 1440×900, on production builds of `main` (bd8dcfe9) and of the
branch. Rules that came out of it: [navigation](../modules/navigation.md).

## Found and changed

| Found on `main` | Now |
|---|---|
| A page opened at the height of the one before it (Meta at 1200 → the Pokémon opened at 1172) | Opens at the top |
| The in-app back pushed a new entry: the browser's Back then reopened the detail | The in-app back is the browser's Back |
| `/games` → a Diário topic → back landed on the forum | Returns to the games |
| Height lost on return in Best teams, Games, and Types and Moves on desktop | Restored in every list tested |
| "Voltar" with no destination; a guide had no back button at all | The button names the place |
| Changing hub tab lost the search and filters of Moves and Meta | The menu opens the list as it was left |
| Tapping the current tab did nothing | Goes to the top; at the top, clears the filters |
| A chunk that did not arrive blanked the whole app, menu included | The page says "Sem internet." and opens by itself when the signal returns |
| A data failure read as empty: "Nenhum torneio ainda", "0 resultados", "não existe", a blank Gyms | Says it failed, with a retry |
| Android's Back with a dialog open left the page | Closes the dialog (Chrome/Edge) |
| 26 tab stops before the content; the focus stayed on the menu after a navigation | "Pular para o conteúdo", and the focus moves to the page |
| Pokémon cards were a button with buttons inside; unnamed selects in the damage calculator; two `h1` on detail pages; Volt used as text (3.1:1) | Fixed at the source |

## Measured

axe-core, 33 routes, nodes in violation:

| | main | branch |
|---|---|---|
| phone, dark | 158 | 2 |
| phone, light | 151 | 2 |
| desktop, dark | 217 | 7 |
| desktop, light | 209 | 7 |

What is left: the check-in week (its rolling figure holds the digits 0–9, which
axe reads as visible text), the mime card on Home, one ghost in the meadow, and
three Pokédex status buttons that sit under the floating dock at that height.

Boot JS: 394.1 → 397.0 KB gzip. Boot CSS: 106.4 → 106.5 KB.

## The three proposals, decided by Enzo on 2026-12-30

1. **The island tucks into the Jogos tab over a primary button** (phone).
   Approved and applied: it covered 11 px of "Começar" on the Quiz at 390×844.
   A competitive-only trainer has no Jogos tab, so there the pill still floats
   (and still covers those 11 px).
2. **Every dock tab shows its name.** Declined: the dock stays label-on-active.
3. **The desktop Pokédex card gets an address.** Approved and applied: Back
   closes the card, and its link can be sent (`navigation.md`).

## Not verified

- Real iOS and Android: the system Back (simulated with a stand-in
  `CloseWatcher`), edge swipe, haptics, screen readers.
- A signed-in account: saving a team to the account, friends, battles.

## Open

- `linkState` in `useEntityNavigate` (about 70 uses) no longer decides where
  Back goes; it can be removed in a pass of its own.
- iOS: the edge swipe with a dialog open still leaves the page.
- Controls under 40 px across the 33 routes: 1267 on a phone (1228 on `main`)
  and 3307 on desktop (3234). Counted by box, before the invisible touch area
  some of them have. Not reviewed one by one.

## What each skill gave

- **apple-design**: enter and leave by the same path → Back is the reverse of
  the way in, height included.
- **mobile-native**: its table found nothing new to fix in tap flash, input
  zoom, safe areas or the theme colour; the system's Back came from this pass.
- **ui-ux-pro-max**: predictable back, focus management, no nested controls.
- **web-design-guidelines**: links that are links, skip link, one `h1`, named
  controls, filters kept in the address.
- **unslop**: only the copy of the new states.
- **taste-skill**: not used; it is for landing pages, and none changed.
