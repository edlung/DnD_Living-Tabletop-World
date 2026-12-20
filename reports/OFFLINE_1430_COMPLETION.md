# Offline Stage 1430 — printing to paper: completion report

Authority: the owner's «выполняй 1-3» of 2026-12-02 (`reviews/OWNER_TABLE_THREE_MORE_2026-12-02.json`),
work order `work-orders/OFFLINE_1430.md`, ADR 0087. Branch `claude/offline-1430-print`, stacked on
Stage 1420 (PR 150).

## What changed

- **`#print-<book>`** (`print/print.ts`, route in `main.ts`): a bar to choose — «Листы героев» (each
  hero can be left out), «Памятка мастера», «Раздатки (N)» — the count of what will print, «Печать»
  (the browser's print or «Сохранить как PDF»); the A4 sheets beside it. The choice stays on the
  device. Opened from the book's title page and every hero's page.
- **A hero's sheet** (`print/hero-sheet.ts`), one A4 page at the table's party and level: portrait,
  class line with the subclass, AC, hit points (with room for the current and temporary ones),
  speed, initiative, proficiency, passive Perception; abilities and saves; skills with
  proficiency/expertise marks; attacks; class and subclass features with a box a use; spells with
  slot boxes; items; Hit Point Dice, death saves, inspiration, coins; the QR code of the card.
- **The DM's memo and the handouts** (`print/dm-memo.ts`): the party's numbers, then each evening —
  goal, scenes with minutes, checks with difficulties, «если провал», people, fights with the foes'
  AC and hit points, clues with boxes; the handouts one a page.
- **`print.css`**: `@page` A4 portrait, the bar screen-only, ink only (the book's dark difficulty
  plates printed as bold text), the sheets shown smaller on small screens.
- Docs: ADR 0087, work order, `apps/table/AGENTS.md`, `docs/AI_CONTEXT_MAP.md`,
  `docs/PROJECT_WORKFLOW.md`.

## Checks

- format, lint, typecheck, context budget, unit tests 331.
- Journeys, Chromium and iPad WebKit: the whole table suite, 92 passed (6 skipped as before); new
  `tests/table/print.spec.ts` (choice, count, kept choice, the print call, nothing chosen; in print
  media the bar is hidden and every hero's sheet is at most one A4 page — the longest, the cleric,
  832 of 1047 px).
- Layout audit of the print page at 1440, 860, 766, 541, 390 and 320 px and the title page at 766
  and 390: no errors, no sideways scroll. A PDF of «Маяк» with handouts: 26 pages.

## Not verified

- A real printer (margins of a given printer driver); Safari's print dialog on an iPad.

## After the deploy (2026-12-02)

Measured on the live site in every one of the 53 books: at the books' own level every hero's sheet
is one A4 page; at the 20th level four sheets ran 1–8 % over. Fix: a sheet with many words (above
1,500 characters of features, spells and items) prints them a step smaller — measured at levels 3,
10 and 20 in «Маяк» and «Карнавал»: at most 1009 of 1047 px. The print journey waits for the sheets
(the live site opens a book more slowly) and checks the 20th level.
