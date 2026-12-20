# Offline Stage 1380 — the evening's log, «в прошлый раз», the pace: completion report

Authority: the owner's choice of 2026-12-01 (`reviews/OWNER_TABLE_NEXT_STAGES_2026-12-01.json`),
work order `work-orders/OFFLINE_1380.md`, ADR 0082. Branch `claude/offline-1380-journal-pace`,
stacked on Stage 1370 (PR 144).

## What changed

- **The log** (`dm/journal.ts`): the book writes the story's spreads opened, the TV's views (not
  the cover or a dark screen), the rolls on the table, fights begun and ended (rounds and the
  fallen), notes written; the same line twice within two minutes once; 800 lines at most. Evenings
  are cut at a six-hour pause.
- **«Журнал»** among the bookmarks (`dm/journal-ui.ts`): «в прошлый раз» on top with where the
  table stopped and «Открыть, где остановились», then every evening line by line, newest open.
- **A new evening** opens with a toast «Прошлый вечер за столом — …» and «В прошлый раз».
- **The pace** (`dm/pace.ts`) at the top of a scene's left page: the evening's minutes, the plan's
  whole, the scene's planned stretch and «в графике» / «отстаёте на …» / «опережаете на …»;
  «С этой минуты» begins again. Going on from the middle of a chapter counts as on time there —
  found while checking: at first it said «опережаете на 30 мин» on a resumed evening.
- Found and fixed: «в прошлый раз» was first drawn as escaped markup (a string inside the
  template).
- Docs: ADR 0082, work order, `apps/table/AGENTS.md`, `docs/AI_CONTEXT_MAP.md`,
  `docs/PROJECT_WORKFLOW.md`.

## Checks

- format, lint, typecheck, context budget (no file over 500 lines), unit tests 309 (6 new in
  `dm/journal.test.ts`) — all pass.
- Journeys, Chromium and iPad WebKit: the whole table suite, 74 passed; two new in
  `tests/table/journal.spec.ts` (last time from a seeded evening, opening where it stopped, the
  pace on time; the log writing spreads and the TV, «С этой минуты»).
- Looked at: the journal slip with «в прошлый раз», the pace on a scene, 1440 px.

## Not verified

- A real evening's length of log; the log on a phone's one-page book; books without minutes (the
  pace is hidden by a unit test only).
