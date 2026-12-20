# Offline Stage 1370 — search in the book, notes in the margins: completion report

Authority: the owner's «Следующий этап» and his choice of 2026-12-01
(`reviews/OWNER_TABLE_NEXT_STAGES_2026-12-01.json`), work order `work-orders/OFFLINE_1370.md`,
ADR 0081. Branch `claude/offline-1370-find-notes` (on main 590336da after PR 143's merge).

## What changed

- **Search** (`dm/find.ts`, `dm/find-ui.ts`): «Поиск» among the bookmarks and «/» open a slip over
  the book. Results as the DM types (two letters at least, up to 40, said so): kind, title, where
  («Вечер второй · сцена 2») and a snippet with the match marked. Scenes, evenings and endings,
  people (the card opens), places, heroes, fights, clues (the place flashes), handouts, notes.
  Case, «ё» and spaces are folded; titles that start with the query come first. Enter opens the
  first result, ↓ goes to the list, Escape closes and gives the focus back; the last query is kept.
- **Notes in the margins** (`dm/margin.ts`): «Заметка» in the left folio, a slip with a field
  (Ctrl/⌘+Enter saves), the note at the top of the left page in the DM's hand with a pen to change
  it; «Убрать заметку» or an emptied note takes it off. One note a spread, kept by what the spread
  is; on the device and in the state file; never on the TV.
- The full-screen QR code moved from `dm/book.ts` to `dm/big-code.ts` to keep the book under 500
  lines.
- Docs: ADR 0081, work order, owner record, `apps/table/AGENTS.md`, `docs/AI_CONTEXT_MAP.md`,
  `docs/PROJECT_WORKFLOW.md`.

## Checks

- format, lint, typecheck, context budget (no file over 500 lines), unit tests 303 (5 new in
  `dm/find.test.ts`) — all pass.
- Journeys, Chromium and iPad WebKit: the whole table suite, 70 passed; two new in
  `tests/table/find.spec.ts` (a person, a scene by Enter and a clue opened from the search, «/» and
  Escape; a note written, kept through a reload, found by the search, taken off).
- Looked at: the search slip at 1440 and 390 px, a note on the title spread at 1440 px. The
  browser's own clear button in the field is hidden (the book draws none).

## Not verified

- Books other than Lighthouse; a long note on a phone's one-page book; the native apps.
