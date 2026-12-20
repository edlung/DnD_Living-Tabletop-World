# Offline Stage 1490 — the hero's name and the level from the DM: completion report

Authority: `reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`, work order
`work-orders/OFFLINE_1490.md`, ADR 0091. Branch `claude/offline-1490-hero-name-level`, stacked on
Stage 1480 (PR 158).

## What changed

- **A hero's name** (`hero-names.ts`, `dm/hero-name-ui.ts`, `party.ts` `atTable`): «Имя» beside
  «Представить на ТВ» on the hero's page; the book opens again with the name everywhere.
- **The table's word to the cards** (`remote/table.ts`, `dm/tell-table.ts`, relay `readTable` and
  `POST …/table`): the level and the names, sent when the book opens and when a card says it is
  there.
- **The card** (`player/card-table.ts`): follows the level and the name, says «Мастер ведёт уровень
  стола: теперь N» or «Имя героя за этим столом: …» once; the level row reads «ведёт мастер»
  instead of «−» and «+» after the first word from the book (changed in place, so a throw or an
  open sheet is not cut).
- **The QR code** (`dm/atlas.ts`, `main.ts`): `.<level>.<name>` after the hero's code.
- **The fight** (`dm/fight-heard.ts`, `fight-state.ts`): a heard roll finds its hero by the key; a
  saved fight shows the names as they are now.

## Checks

- Unit tests `hero-names.test.ts` (the name's link there and back, the message's reading) and the
  relay's `server.test.ts` (the new route).
- Journey `tests/table/hero-name.spec.ts` on Chromium and iPad WebKit: a phone open while the DM
  names the hero and raises the level; a phone that opens the QR code later with no link; the
  book's name back. The whole journey suite ran: three older journeys needed changes — the name's
  button moved out of the hero's heading (two journeys read the heading as the name), and the
  levels journey now opens the code without the table's room (a card that hears the book no longer
  sets its own level).
- Layout audit: the hero's page at 1180, 766 and 390, the name's slip at 766 and 390, the card's
  level row at 390 — no finding.

## Not verified

- Real phones; the live relay with the new route.

## Known limits

- A card drawn again for a new level or name closes a sheet or a throw that was open at that
  moment.
- No new heroes and no other classes.
