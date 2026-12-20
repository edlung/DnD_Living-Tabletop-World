# Offline Stage 1730 — a class reaches an open phone: completion report

Authority: `reviews/OWNER_TABLE_COMFORT_2026-12-03.json` (item 2), work order
`work-orders/OFFLINE_1730.md`, ADR 0107 (§5). Branch `claude/offline-1730-class-told` from main.

## What changed

- **The book tells the cards the heroes' classes** (`dm/tell-table.ts`): with the table's level
  and names, one `tell` of kind `class` for the table — each hero the DM chose for, its build or
  null for the book's own, and whether the book has magic — and none while the DM chose nothing.
  No change to the relay.
- **The card follows it** (`player/card-table.ts` `classHeard`, `hero-class.ts`): it keeps the
  word (`heardclass:<book>:<hero>`), and when the class differs from the one it shows, says
  «Мастер дал герою класс: …» once and is drawn again with it. Opened again by its code, it takes
  what the book told over what the code was shown with; on the DM's own device the DM's choice wins
  (`classOnDevice`).

## Checks

- Format, lint, types, unit tests; the full validation on the stack's top (565 unit tests, 241
  journeys passed, 9 skipped). Its first run failed ten journeys of the phones' link: the class
  went as a message for each hero at every book's opening, and the relay's limit of a home's
  posts a minute refused the rest. It is one message now, sent only when the DM chose a class.
- A new unit test of the word's reading (`hero-class.test.ts`).
- New journey `tests/table/class-told.spec.ts` (both browsers): a phone open on Финн's code turns
  into a Bard's card when the DM gives him the class, says so, keeps it after a reload, and turns
  back when the DM gives the Fighter back. `class-at-table` and `hero-name` pass beside it.

## Limits

- A phone with no link to the book still needs the code shown again.
- Not merged, not deployed.
