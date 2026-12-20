# Offline Stage 1660 — the evening's diary: completion report

Authority: `reviews/OWNER_TABLE_DIARY_CHECK_2026-12-03.json` («Делай 1 и 2»), work order
`work-orders/OFFLINE_1660.md`, ADR 0106 (§1–4). Branch `claude/offline-1660-evening-log` from
main.

## What changed

- **A diary on every device** (`apps/table/src/diary/`): from the first page on, the device writes
  down the pages opened with the milliseconds they took, the presses by the words on the control
  (and its kind, `data-p` or `data-act`), the scripts that failed and the files that did not
  come, the book's link to the players' phones dropping and coming back, and a newer version of
  the table taking the page's place.
- **What is never written**: what was typed, and a hero's code — its page is «карточка по коду
  героя», a link to it `#hero-…`.
- **The device's, not the table's**: key `ltw-diary`, outside `ltw-table:`, so the state file and
  the copies of the table do not carry it and a press does not mark the table changed. The newest
  2000 entries, each at most 160 characters; written every three seconds and when the page hides.
- **On the shelf, «Дневник для разбора»** (folded): how many entries since which day and how many
  failures, «Сохранить дневник в файл» (`дневник-<day>-<screen>.json`, with the browser's own
  words, the screen, the language and the table's build), a note for the look afterwards, and
  «Очистить дневник» by two presses.
- The evening's guide (`docs/OFFLINE_EVENING_RU.md`) says to save the diaries after the evening.

## Checks

- On the branch: format, lint, types, context budget (422 files, none over target), 535 unit
  tests. The full validation, journeys included, runs on the stack's top (Stage 1670's report).
  Its first run caught the diary's block borrowing the copies' class: three journeys of the
  copies found two blocks. The diary has its own class now, drawn the same.
- New unit tests `diary/log.test.ts` (5): the newest entries kept, each on one short line; only
  entries of the right shape read back; a press in its own words, a hero's code never; the count
  of entries and failures; the file's kind and name.
- New journeys `tests/table/diary.spec.ts` (2, Chromium and iPad WebKit): pages, presses, a
  failed script and a note reach the saved file, and the diary clears by two presses; a hero's
  code is not in the diary, and the diary is not among the table's keys.
- The shelf's block looked at in a browser at 766, 390, 320 and 1440 px, dark and light: the
  layout audit finds no error; at 1440 px the note's field was too wide and is capped at 640 px.

## Not checked

- On a real phone and the TV's own browser: the diary is written there by the same code, untried.

## Limits

- A phone's diary is on the phone: a player saves it from that phone's shelf.
- The words on a pressed control can hold a hero's or a place's name.
- Not merged, not deployed.
