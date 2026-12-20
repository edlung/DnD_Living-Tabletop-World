# Work Order — Offline Stage 1220: every book on the table

Authority: as Stage 1210 (`work-orders/OFFLINE_1210.md`; the owner's answers of 2026-11-29: all 55
books as packs). Program `docs/OFFLINE_TABLE_PLAN.md` §2 and §10. Branch
`claude/offline-1220-books`, stacked on `claude/offline-1210-frame`.

## Deliver

1. **The builder opens to the library**: `scripts/table-packs/sources.ts` finds every book of
   `fixtures/campaign-library/index.json` under `campaigns/` and its four-player table edition (or
   the nearest party size); `book.ts` reads both picture layouts — the older books' `assets/manifest.json`
   and `runtime/`, and the 2026 collections' `illustrations/` (the opening plate, portrait cards) and
   `assets/table/` (cut-out places, people and foes) — falling back from a place's own picture to
   the opening plate set there, its battle map, then its cut-out.
2. **Every book opens**: every spread of every library book walked in the built app (no error, no
   empty page, no broken picture), the TV and the player's picker opened for each; sample spreads
   of six families looked at at 1440×900 and 766×799.
3. **A check in CI** that every library book makes a pack (`scripts/table-packs/books.test.ts`:
   assembled without encoding, every picture its JSON names has a source, the parts the table
   opens are present).
4. `--starter all` ships every built book in the app (a test build that walks them all).

## The two built-in books

Ravenford and Hollowmere (`fixtures/ravenford-ru`, `fixtures/hollowmere-ru`) are marked
`awaitingReading`: the owner closed them until he reads them (the DM book program). Their table data
are seeds, not table editions; their adapter is made when he opens them. This stage ships the 53
library books.

## Boundaries

As Stage 1210. No text written; no picture generated (books without painted controls keep drawn
dice and plain skill rows).
