# Offline Stage 1480 — «Как играть» for a first table: completion report

Authority: `reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`, work order
`work-orders/OFFLINE_1480.md`. Branch `claude/offline-1480-how-to-play`, stacked on Stage 1470
(PR 157).

## What changed

- **«Как вести игру»** (`dm/rules-page.ts`): the reference's second spread (`leaves.ts`: the
  reference leaf with `rules`), seven short parts. The title page has «Ведёте впервые? Как вести
  игру», the contents a row of its own, the reference's «Правила под рукой» points to it.
- **«Как играть»** (`player/card-help.ts`): a chip beside «Вдохновение» opens a sheet — what to
  press for a check, a saving throw, an attack, advantage; КД, хиты, Сл, бонус мастерства,
  вдохновение, отдых; a turn in a fight; the pause. It opens at its top.

## Checks

- Journey `tests/table/how-to-play.spec.ts` on Chromium and iPad WebKit; `phone`, `find` and `path`
  still pass (the book has one leaf more).
- Layout audit: the spread at 1180, 766 and 390, the sheet at 390 and 320 — no finding of this
  stage's (the spread's page scrolls like every long page of the book).

## Not verified

- Whether a real newcomer understands the words: that is the evening at a real table.

## Put to the owner

- A one-evening adventure for ages 8+ and 2–6 players, and editions for a party of two: the
  library's shortest book is six evenings, its three books for 8+ are twelve evenings for 3–4
  players. Both are new campaign content (texts and pictures by the studio's route), not started.
