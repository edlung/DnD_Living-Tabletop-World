# Offline Stage 1390 — the night page, the large type, the table's sound: completion report

Authority: the owner's choice of 2026-12-01 (`reviews/OWNER_TABLE_NEXT_STAGES_2026-12-01.json`),
work order `work-orders/OFFLINE_1390.md`, ADR 0083. Branch `claude/offline-1390-night-sound`,
stacked on Stage 1380 (PR 145).

## What changed

- **«Ночь»** among the bookmarks (`dm/room.ts`, `styles/room.css`): dark paper, light ink, dimmed
  pictures; the read-aloud box and every white glaze of the pages, cards and slips dimmed. Kept on
  the device for every book.
- **«Шрифт»** among the bookmarks: the pages, cards and slips zoomed by 1.15 and laid out again.
- **The table's sound** in the TV's menu: Тишина, Дождь, Ветер, Очаг, Толпа, Ночь — the five
  synthesized soundscapes of ADR 0059 brought back from `194ca2ae` into `apps/table/src/ambience/`
  (with their unit tests and the recording stand-in of the audio context). One player on the DM's
  device, after the first press, silent while the book's sound is off, kept per book, written in
  the evening's log.
- Found and fixed while checking: the two switches first sat in the binding's margin and broke the
  tray onto two rows at 1440 px; they moved among the bookmarks. The read-aloud box stayed light on
  the night page; it and the other glazes are dimmed.
- Docs: ADR 0083, work order, `apps/table/AGENTS.md`, `docs/AI_CONTEXT_MAP.md`,
  `docs/PROJECT_WORKFLOW.md`.

## Checks

- format, lint, typecheck, context budget (no file over 500 lines), unit tests 318 (9 brought back
  in `ambience/`) — all pass.
- Journeys, Chromium and iPad WebKit: the whole table suite, 78 passed; two new in
  `tests/table/room.spec.ts` (night and type through a reload, the night page's paper dark; the
  sound picked, kept and written in the log).
- Looked at: the night page on a scene at 1440 px and a person's page at 390 px, the large type on a
  scene, the TV menu with the sounds; the bookmarks row at 320, 390 and 768 px scrolls inside itself
  without the page scrolling sideways.

## Not verified

- The soundscapes by ear on a real TV (the graph is checked by unit tests; a headless browser plays
  nothing); the night page in every book's colours (checked on Lighthouse).
