# Offline Stage 1740 — the table saved to the server at an evening's end: completion report

Authority: `reviews/OWNER_TABLE_COMFORT_2026-12-03.json` (item 4), work order
`work-orders/OFFLINE_1740.md`, ADR 0109 (§5). Branch `claude/offline-1740-autosave` on
`claude/offline-1730-class-told`.

## What changed

- `dm/evening-save.ts` `afterEvening`: when the DM ends the evening — from the journal's slip or
  the evening's last page — a table that has a code (made on the shelf's «Стол на сервере») is put
  on the server again, with «Стол сохранён на сервере под кодом …» or, if it fails, the reason and
  the file to save instead. A table without a code is offered the file, as before.
- The save card on an evening's ending (`dm/story.ts`) says the code and when the last copy was
  made (`meta:server-saved`), or, with no code yet, that the shelf can make one.

## Checks

- Format, lint, types; the full validation on the stack's top.
- New journeys `tests/table/evening-save.spec.ts` (2, both browsers): a table with a code, raised a
  level in an evening that is then ended, says it was saved, and another device takes it back at
  level 4; with no code the save card says where to make one. `journal` and `keeping` pass beside.

## Limits

- Without the internet the evening ends as before and the notice says the server was not reached.
- Not merged, not deployed.
