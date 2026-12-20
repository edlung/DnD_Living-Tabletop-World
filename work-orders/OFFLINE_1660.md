# Work Order — Offline Stage 1660: the evening's diary

Authority: the owner's «Делай 1 и 2» (`reviews/OWNER_TABLE_DIARY_CHECK_2026-12-03.json`). Branch
`claude/offline-1660-evening-log` from main. ADR 0106 (§1–4).

## Deliver

1. A diary on each device: the pages opened and how long they took, the presses, the failed
   scripts and missing files, the book's link to the phones, a newer version of the table.
2. Never what was typed, never a hero's code; not in the table's state file.
3. On the shelf: how much is written and how many failures, «Сохранить дневник в файл», a note
   for the look afterwards, «Очистить дневник» by two presses.
4. Unit tests of the diary's arithmetic, journeys of the shelf's block and of what is never
   written; the shelf looked at in a browser.

## Boundaries

Nothing sent over the network. No change to the relay, the packs or the books. No merge, no
deployment.
