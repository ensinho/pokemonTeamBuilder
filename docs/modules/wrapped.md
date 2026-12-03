# PokemonBuilder Wrapped (2026-12-03)

> **Enzo, 2026-12-03:** "Similar ao Spotify Wrapped, vamos criar o
> PokemonBuilder Wrapped, com o mascote super interativo que apareça para
> todos os users, com animações fluidas de story… design expansivo em desktop
> e clean mobile… mostrando os dados do ano, quizzes, Champion Challenge,
> estatísticas, times… logins e streaks… e modelo de compartilhar em redes e
> story permitindo download."

The trainer's year told as a story at **`/wrapped`**, by the mascot, ending on
a poster to share. Every trainer has one — a guest too.

## The pieces

| File | Job |
|---|---|
| `src/utils/wrapped.js` (+ test) | **Everything decided.** The season (`wrappedSeason`: Dec 1 → Jan 15, January looks back on the year that ended), the figures of the year (`wrappedFigures`), the Pokémon of the year (`topPokemon`: a team slot 3, the bench 2, the partner 2, a favourite 1, once per species per team), the type of the year (`topType`), the archetype (`pickArchetype`, six of them, each with an artwork, a type tone, a mood and a pose), the slides in order with the mascot's mood/pose/one-shot for each, the poster's four figures and its image geometry. Views never re-derive any of it. |
| `src/hooks/useWrapped.js` | Reads what the stores already hold (`useTrainerBadges().stats`, saved teams, favourites, the bench, rewards XP → level, the round's `fullDays`, quiz runs, battles, friends) plus the Pokédex index (names for favourites), and hands them to `buildWrapped`. `ready` when the puzzles' listener and the index answered. |
| `src/components/views/WrappedView.jsx` | The route. Takes a **snapshot** when the story starts (ready, or after 2.5 s) so a figure never changes under a slide; closing goes back (or Home). Watching to the poster sets `ptb:wrappedSeen:<year>`. |
| `src/components/wrapped/WrappedStory.jsx` | The player: segments filling on a CSS clock (`animation-play-state` is the pause), tap right/left, hold to pause, swipe sideways to turn, down to close; ←/→, Space, Esc. Pauses when the tab hides. Carries the night and the mascot across slides. |
| `src/components/wrapped/WrappedSlide.jsx` | One slide's words and figure (intro, days, champion, games, teams, pokemon, type, level, archetype). `Figure` — digits rising out of a mask in a shrinking-gap wave; never a count-up. |
| `src/components/wrapped/WrappedPoster.jsx` + `drawWrappedShare.js` | The last slide: the PNG itself (what you see is what you share), 9:16 story or 4:5 post, Salvar (share sheet on a phone, download elsewhere), Instagram, X (intent + image on the clipboard), the link. Both images drawn when the poster opens, so the share sheet keeps the tap's gesture (the receipt's rule). |
| `src/components/wrapped/WrappedInvite.jsx` | The Home's invitation, for everyone, only in the season, lazy (draws nothing out of it). "Agora não" hides it for the season (`ptb:wrappedInviteHidden:<year>`). |
| `src/styles/wrapped.css`, `wrapped-invite.css` | The night, the choreography, desktop expansive / phone clean. |

## Slides

intro → days (active days, longest streak, check-ins, a tier in words) →
champion (official wins, Cynthia vs Blue, flawless) → games (PokéPuzzles,
quizzes, days of four) → teams → Pokémon of the year ("Quem é esse Pokémon?":
the silhouette turns into the artwork) → type of the year (its colour floods
the night) → level and badges → archetype → poster.

A slide with nothing to say is **left out**, never shown as a zero; intro,
level, archetype and poster always stay. Dated records (teams' `updatedAt`,
quiz runs' `updatedAt`) count only in their year; counters with no date (days,
streak, Champion wins, puzzles) are the trainer's whole history — the site is
younger than a year, so that is the year.

**No fake ranks.** The days slide shows a tier in words
(`daysTier`: visitor · frequent · regular · legend), never "top X%": the app
has no distribution of other trainers to quote.

## Motion (the choreography)

- **Carried, not re-entered:** the night (the mascot's silhouette `GHOST_PATH`,
  two rings, a pool of light) moves to a place per slide on the glide spring
  and takes the slide's type colour (`--wr-tone`, an `@property` so it
  transitions); the mascot walks to a place per slide (desktop) and plays the
  slide's one-shot; the progress.
- **Per slide, one entrance each:** kicker + figure lead together, words follow
  (~260 ms), detail last; decoration fades only. Nothing waits to be tappable.
- **Resting CSS is the end**, so reduced motion shows each slide finished; the
  progress still runs.
- Loops: only the archetype's aura (rings breathing, opacity/scale) — never
  rays, the archetype can be Fire.

## The mascot

One `<Mascot size="fill" playground stage>` for the whole story: his mood,
pose and one-shot come from the slide (`utils/wrapped.js`), his line from
`wrapped.slides.<id>.mascot`; poking him swaps in `wrapped.pokes.*` and the
playground's own petting / Shadow Ball / drag all work. His taps never turn
the page (`data-wrapped-keep`).

## Rules

- `/wrapped` is `noindex` (`api/render-meta.js` NOINDEX_ROUTES): it is the
  visitor's own page. The shared link opens the visitor's **own** Wrapped.
- The poster carries the trainer's own display name and figures — never
  another trainer's anything.
- Analytics: `wrapped_open`, `wrapped_share` (analytics.md).
- A new slide: a branch in `buildWrapped` (with its skip rule and a test),
  copy under `wrapped.slides.<id>` in both languages, a `SLIDE_MS` entry, a
  night position in `wrapped.css`.
