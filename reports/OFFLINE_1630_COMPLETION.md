# Offline Stage 1630 — who plays: completion report

Authority: `reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`, work order
`work-orders/OFFLINE_1630.md`, ADR 0101. Branch `claude/offline-1630-hero-builds` on
`claude/offline-1620-older-screens`. The first stage of queue 3.

## What changed

- **Every hero's gender** — 392 heroes of 53 books, 184 men and 208 women — is written in
  `campaigns/<book>/assets/table-editions/heroes.json` and carried into the pack
  (`scripts/table-packs/book.ts`). Read from each hero's name and description; five heroes whose
  words did not say were settled by their portraits.
- **For three players a book offers two men and a woman** (`apps/table/src/who.ts`). Of the 43
  books with a table of three, 36 offered two women and a man; now each offers two men and a
  woman, changing one hero — of the same class where the book has one. In «Маяк Между Ветрами»
  the three are Финн, Тэс and Мика; Ася steps aside.
- **«Кто играет»** on the DM's title page (`dm/who-ui.ts`): every hero the book has, the ones at
  the table pressed. A press takes a hero in or out while the number of players stays one the book
  is written for; the number follows the pick, and the fights follow the number. The pick is kept
  with the book's state, a group of players its own.
- `atTable` now gives the party as `heroes` and the whole book as `roster`.

## Checks

- `pnpm run validate` on the branch: format, lint, types, context budget (384 files, none over
  target), 456 unit tests, the build, the floor, 177 journeys passed and 9 skipped (Chromium and
  iPad WebKit).
- New unit tests `apps/table/src/who.test.ts` (6): the trio kept when it already fits, one hero
  changed, the class kept when a hero of it can come, a book that cannot or does not say; a press
  in and out, and the numbers a book is written for.
- The library's test (`scripts/table-packs/books.test.ts`, all 53 books): every hero has a
  gender, and every book with a table of three offers two men and a woman.
- Journey `tests/table/party.spec.ts` (2 × 2 browsers): three players get Финн, Тэс and Мика; the
  DM takes a hero out, the number follows, nobody of the least three can leave before another
  comes, the pick stays after the page is opened again, and another number brings the book's own
  heroes.
- Layout: the `ui-layout-audit` script and screenshots of the title page at 766 × 799, 1440, 390,
  320 and 2560 px, with a book of four heroes and a book of seven. No finding in what the stage
  added.

## Not checked

- The genders against all 392 portraits: five were looked at. A wrong one changes only which three
  are offered first, and the DM's pick overrules it.
- A real table.

## Limits

- To change one hero for another the DM adds the new one, then takes the old one out.
- With four or more players the book offers the party it was written with, whatever its genders.
- No hero's sheet or class changes here: that is Stages 1631–1639.
- Not merged, not deployed.

## Mended after the merge

A fight seated the heroes the book wrote it with, by name: with another pick — and so with the
trio of two men and a woman in the 36 books that offered another — the hero who stepped aside
still stood in the fight as a bare key and the one who came did not. `who.ts` `seated` now gives a
fight's party seats to the heroes at the table (`party.ts` `atTable`); unit tests for the seats
and a journey that begins a fight with three players. Found on 2026-12-02 while reading the fight
for Stage 1640, before any deployment.
