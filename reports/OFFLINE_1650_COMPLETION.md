# Offline Stage 1650 — a book's plan of levels: completion report

Authority: `reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`, work order
`work-orders/OFFLINE_1650.md`, ADR 0103. Branch `claude/offline-1650-levels` on
`claude/offline-1631-builds`.

## What changed

- **Every evening of every book has its level** in the pack. The three books of twelve evenings
  keep the plan their authors wrote (3 → 4 → 5); for the other fifty the builder makes it
  (`scripts/table-packs/level-plan.ts`): the third level at the start and two rises in a book of
  up to nine evenings — eight evenings: 3, 3, 3, 4, 4, 4, 5, 5; six: 3, 3, 4, 4, 5, 5 — three in
  a longer one.
- **An evening's ending before a rise says so** («Новый уровень»): what the heroes gain, that it
  is the table's reward, and the press that raises the table's level; when the table is already
  there it says so and offers nothing to press (`dm/evening-extras.ts` `levelUp`).
- An evening's opening keeps Stage 1520's line «Уровень героев по книге: N» and its own reminder —
  now in every book.

## Checks

- `pnpm run validate` on the branch: format, lint, types, context budget (391 files, none over
  target), 470 unit tests, the build, the floor, 185 journeys passed and 9 skipped (Chromium and
  iPad WebKit).
- New unit tests `scripts/table-packs/level-plan.test.ts` (4): the plans for six, eight, ten and
  twelve evenings; never falling, never two levels at once, from one to sixteen evenings; a book's
  own plan kept and a partial one filled.
- The library's test (all 53 books): every evening has a level, the first is the third, no fall,
  no jump, the final at the fifth or above.
- Journey `tests/table/level-plan.spec.ts` (2 × 2 browsers): the ending of the starter book's
  sixth evening says the fourth level and one press raises the table; an ending that is not
  before a rise says nothing; a book of eight evenings, added from its file, plans 3, 4 and 5.
- Layout: the card on an evening's ending at 766 × 799, 1440, 390 and 320 px, by the audit script
  and by eye.

## Not checked

- A real table rising a level in the middle of a book: the cards on the relay follow the table's
  level as before, which Stage 1310's journey covers.

## Limits

- The three books of twelve evenings rise twice, as their own text says, not three times as the
  rule for a long book would give.
- A rise is the DM's press: the book does not raise the table by itself.
- The fights are not yet counted for these levels: that is Stage 1640.
- Not merged, not deployed.
