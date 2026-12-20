# Offline Stage 1420 — the path through the evenings: completion report

Authority: the owner's «выполняй 1-3» of 2026-12-02 (`reviews/OWNER_TABLE_THREE_MORE_2026-12-02.json`),
work order `work-orders/OFFLINE_1420.md`, ADR 0086. Branch `claude/offline-1420-evening-path`,
stacked on Stage 1410 (PR 149).

## What changed

- **The contents page is the path** (`dm/path.ts`, `dm/path-ui.ts`, `story.ts`): every evening with
  its hint — «Лента здесь» (or «Открыт последним»), «сыгран», «Дальше по книге» — the clues the
  table found of the evening's own, and the days the log saw it; above, «Сыграно N из M вечеров ·
  дальше по книге: …» and that the order is a hint, not a lock.
- **The DM's marks**: «сыгран» beside each evening and at the evening's end beside «Заложить
  ленту»; «Стол нашёл» on each clue (the clue chips of an evening and a scene show it). Kept on the
  device with the book (the state file carries them), written to the log.
- **Not guessed**: ADR 0074's «open by a clue» hint — the library's clues record where they lie,
  not where they lead.
- **Defects found on the way** (live since Stages 1370/1390 and earlier): in a 766 px window the
  bottom bookmarks cut «Оглавление» and laid «Ночь» over «Справочник» — the book's five tools are
  icons there now (names kept for screen readers) and all names go under 760 px; on a phone the
  ribbon's tail covered the running head; every clue said «Как найти. inspect» in English — now
  «Осмотреть место.». `pickRumour` moved to `notes.ts` to keep `book.ts` under 500 lines.
- Docs: ADR 0086, work order, `apps/table/AGENTS.md`, `docs/AI_CONTEXT_MAP.md`,
  `docs/PROJECT_WORKFLOW.md`.

## Checks

- format, lint, typecheck, context budget (0 over target), unit tests 331 (new `dm/path.test.ts`).
- Journeys, Chromium and iPad WebKit: the whole table suite, 88 passed (6 skipped as before); new
  `tests/table/path.spec.ts` (the path from nothing marked to a ribbon, a played evening, a found
  clue and a reload; the clue's method in Russian).
- Layout audit of the contents, clues and an evening's end at 1440, 900, 766, 761, 720, 700, 600,
  390 and 320 px: no errors left but the two by design (the fore-edge tabs' icons sit right of the
  box centre because the tab slides under the book; the two pages of a spread touch).

## Not verified

- A table's real evenings: whether «сыгран» by hand is enough or the DM wants it set at «Заложить
  ленту» by itself.
