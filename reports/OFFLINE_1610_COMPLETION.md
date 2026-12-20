# Offline Stage 1610 — the players' start and end of an evening: completion report

Authority: `reviews/OWNER_TABLE_PLAYERS_EVENING_2026-12-02.json`, work order
`work-orders/OFFLINE_1610.md`, ADR 0099. Branch `claude/offline-1610-evening-for-players` on
`claude/offline-1600-groups` (pull request 172, held unmerged while GitHub Actions was down).

## What changed

- **A card of words on the TV** (`TvView` kind `told`; `tv/views.ts`, `styles/told.css`): a mark,
  a title, up to six lines, a place's picture dimmed behind them. The words ride in the state, so
  a TV on another device shows them too (`remote/screen.ts` reads the mark, the lengths and the
  place's key).
- **The words come from the journal and only from what the table saw** (`dm/told.ts`): «В прошлый
  раз» — where the table went, whom it fought, where it stopped; «Итог вечера» — the time at the
  table, the scenes, the fights, the dice thrown; «Конец истории» — the evenings, the time, the
  scenes, the fights, the dice and the heroes' names. Not the DM's notes, not who fell, not a
  roll's number.
- **Where the DM sends them**: «Напомнить столу на ТВ» beside «в прошлый раз» in the journal's
  slip (with a line saying the notes stay with the DM); «Итог вечера на ТВ» in the slip while an
  evening goes on and on an evening's ending; «Конец истории на ТВ» on the ending of the book's
  last evening. A button with nothing to tell is not drawn.
- **«Хроника» on paper** (`print/chronicle.ts`): a new choice on `#print-<book>`, off until
  picked and unavailable before the first evening — the story's count and every meeting with its
  date, length, scenes, fights and dice.
- `docs/OFFLINE_EVENING_RU.md` tells the DM of it (step 7).

## Checks

- `pnpm run validate` on the branch: format, lint, types, context budget (371 files, none over
  target), 425 unit tests, the build, 169 journeys passed and 9 skipped (Chromium and iPad WebKit).
- New unit tests `apps/table/src/dm/told.test.ts` (8): each card's lines; no note, fallen hero or
  roll's number in any; a try of minutes and an opening alone tell nothing; the place and the
  title falling back to the book; lengths kept; the far screen reading a card as sent and
  refusing six malformed ones.
- New journey `tests/table/told.spec.ts` (4 × 2 browsers): «В прошлый раз» reaches the TV of the
  same device without the note that the slip shows the DM, begins the evening and is a line of the
  journal; an evening's ending tells «Итог вечера» and the book's last one «Конец истории»; an
  evening that is not the last, with no evening going on, offers neither; «Хроника» is disabled
  before the first evening and prints the scenes and fights without the note.
- Layout: the `ui-layout-audit` script and screenshots — the journal's slip, an evening's ending
  and the print page at 766 × 799, 1440, 390 and 320 px; the three cards on a TV at 1920 × 1080,
  1280 × 720 and 766 × 431. No finding in what the stage added. By eye: «Конец истории» was
  changed to one number a line, and the chronicle's type made larger than the DM's memo.

## Not checked

- A real TV from the couch, a TV on another device over the real relay (the reader is unit-tested;
  the journey uses the TV of the same device), paper from a real printer.
- A real evening: whether six lines are the right amount to read aloud.

## Limits

- A book has no written epilogue: «Конец истории» is the table's own count. A written one is the
  books' work (queue 3).
- The card says scenes by the book's own page titles; a title that gives something away is said
  only after the table has played that scene.
- Not deployed. The VPS is on release 8d9c90eb; the next deploy carries queue 1 and Stage 1600
  too and needs the relay's `hub.ts` and `server.ts` (from queue 1).
