# Offline Stage 1450 — the age on the shelf: completion report

Authority: `reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`, work order
`work-orders/OFFLINE_1450.md`. Branch `claude/offline-1450-age-on-shelf` from main `323a3173`.

## What changed

- **The age in the pack** (`scripts/table-packs/book.ts`): `audience` from the library's card —
  8+ in 3 books, 12+ in 17, 14+ in 8, 16+ in 5, 18+ in 10, 21+ in 10 — and in the shelf entry
  (`packs/shelf.ts`).
- **On the shelf** (`shelf.ts`, `library-find.ts`, `packs/families.ts`): the age on each cover; the
  chips «Игрокам от 8 / 12 / 14 / 16 лет» keep the books for that age and younger.
- **In the book**: «Возраст» among the title page's facts (the three books for 8+ said it nowhere).
- **The families**: a family or cosy book is a light one («moon-pearl», 8+, and «rain-bureau», 12+,
  were under «Детективы и нуар»); the family is «Лёгкие и добрые».

## Checks

- Unit tests: the age's reading and the family rule; all 53 books say their age
  (`scripts/table-packs/books.test.ts`).
- Journey `tests/table/library.spec.ts`: the age on a cover, the chips narrowing 9 books to 1, 2 and
  5, and back.
- Layout audit of the shelf with the new row at 1440, 766, 390 and 320: no new finding.
- The full validation is run once for the stack of Stages 1450–1500 and reported with the last one.

## Not verified

- The real library of 53 books on the live shelf (after a deploy).
