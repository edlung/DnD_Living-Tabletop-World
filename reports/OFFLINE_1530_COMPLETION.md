# Offline Stage 1530 — reading ahead is not playing: completion report

Authority: `reviews/OWNER_TABLE_SECOND_PASS_2026-12-02.json`, work order
`work-orders/OFFLINE_1530.md`, ADR 0093. Branch `claude/offline-1530-reading-ahead` on
`claude/offline-1520-book-shows-what-it-knows`.

## What was wrong

The log wrote every story spread opened, so a scene read the day before began an «evening»: the
pace line counted from it (seen live: «опережаете на 1 ч 15 мин» with nobody at the table), «в
прошлый раз» told of the preparation, the path showed the day as played.

## What changed

- **The rule** (`dm/journal.ts`): `write` logs a scene or a note only while an evening goes on;
  a line of the TV, a roll or a fight begins an evening and writes the scene open then first
  (`reading`); `eveningOn`, `endEvening` (an `end` line), `dropEvening`, `onEveningBegin`.
  `evenings` cuts at an end line as at a pause of six hours.
- **The book** (`dm/journal-ui.ts`): «Вечер не начат: журнал и часы стоят — книгу можно читать
  заранее» with «Начать вечер» in the pace line's place on an evening's opening and a scene; the
  toast «Вечер начат» with «Это проба»; in the slip «Вечер идёт … Закончить вечер» and, in each
  evening, «Это была не игра — стереть вечер» (the second press does it). `bindJournal` now owns
  the slip (`open`) and the book's three presses (`press`).
- «Закончить вечер» on the evening's ending spread (`dm/story.ts`); the table's sound begins no
  evening (`dm/room.ts`).
- `dm/call.ts`: the call for a roll on the TV, moved out of `dm/book.ts` (493 lines).
- The evening's guide `docs/OFFLINE_EVENING_RU.md` names «Начать вечер».

## Checks

- Unit tests `dm/evening.test.ts`: nothing logged while reading; the press and what follows; the
  table's act with the open scene first, another book's reading apart; the end and the evening
  after it; the pause; an evening taken out.
- Journeys `tests/table/journal.spec.ts` (four, two new): «в прошлый раз», then «Вечер не начат»
  and the pace on time once begun; reading logs nothing, a picture on the TV begins the evening,
  «Закончить вечер» makes the next scene reading again; «Это проба» and the slip's two presses.
  `path.spec.ts` and `room.spec.ts` begin the evening first.
- All Chromium journeys after the change: 69 passed once these four were rewritten.
- Seen at 766 × 799: the line on an evening's opening, the slip with an evening going on.
- The full validation and the layout audit are run once for the stack of Stages 1510–1540 and
  reported with the last one.

## Limits

- A table that never presses «Начать вечер» and uses no TV, no roll on the table and no fight has
  no log of the evening (ADR 0093, consequences).
- A DM who tries the TV or a fight before the evening begins one; the book says so and gives the
  way back, but does not guess.
- Logs written before this stage keep their readings until the DM takes them out.
