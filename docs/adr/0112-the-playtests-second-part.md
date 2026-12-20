# 0112. What the playtest's second part changed in what the book, the cards and the TV say

- Status: **Accepted** 2026-12-09 by the owner's «Да, сливай» after the report that listed these
  readings (`reviews/OWNER_TABLE_PLAYTEST_B_2026-12-09.json`). His first words were «дальше по
  плану»; the session read them as findings 12–28 of
  `reports/PLAYTEST_BROKEN_WHEEL_2026-12-09.md`, each as the report proposed. He merged without a
  remark on the readings below; they stay his to overrule.
- Amends: ADR 0093 (what begins an evening), ADR 0095 (a new kind of the book's word), ADR 0099
  (what the table is told of its evenings), ADR 0111.
- Context: most of findings 12–28 are fixes inside one screen. Six change what the devices say to
  each other, what the table is told, or how a book's own data is shown, and are written down
  here.

## Decision

1. **An evening ends with one press.** «Закончить вечер» marks the evening played, lays the
   ribbon, shows «Итог вечера» on the TV and then ends the evening; the phones are told with a
   new kind of the book's word, `evening` (`{ id, over: true }`), and say «Вечер окончен». The
   card is shown before the evening ends and its journal line is written with `begins: false`, so
   closing an evening cannot begin a new one. The separate steps stay under «По отдельности».
2. **A roll alone does not begin an evening.** A TV picture and a started fight still do, with the
   undo «Это проба». The report proposed "only by the button"; a DM who forgets the button would
   then lose the evening's journal, so the rule is narrower.
3. **What the table is told.** «Итог вечера» and «В прошлый раз» carry the time at the table and
   the number of rolls, the scenes, the fights, the clues, what was decided («Так вышло» marks on
   the ending page's consequences) and up to three moments — a natural twenty, a hero back on
   their feet. Who fell stays in the journal, as ADR 0099 decided. A card of more than four lines
   is set in two columns.
4. **A handout on the TV goes page by page.** It is set upright at 4 % of the screen's height and
   cut into pages by rows (`handout-pages.ts`); the view carries `page`, and a second «На ТВ» on
   the shown handout turns it. On a screen squarer than 16:9 the type follows the width, so the
   same pages fit.
5. **Short names on the TV's fight.** The strip and the figures on the map show the first word of
   a name with its number («Гоблин 2»). A name beginning with an adjective is cut to it
   («Сторожевой»); the book's own page keeps full names.
6. **A book's lists and lengths are shown in the table's words, the data unchanged.** A brief's
   `duration` is read into «8 вечеров · по 3 часа» (`length.ts`); the lines of `exclude` that are
   agreements (a pause, a skip, topics agreed beforehand) are shown apart from «Чего не будет»,
   without crosses (`dm/limits.ts`); «N игроков + ведущий» is shown as «N игроков и мастер».
   «Улики здесь» lists a clue on the scenes whose text names it, and by its place only when no
   scene of the evening does (`dm/scene-clues.ts`).

## Not decided here

- The books' own word for the DM is «ведущий» (about 900 places in 54 books) while the table says
  «мастер»; the steps' «карточка боя — на странице стола» stands in every book. Changing either is
  a text pass over the library with its own tools (`scripts/campaign-text/`), not done here. Only
  «Ночь в «Сломанном колесе»» was corrected in place (1к6 for 1d6, «МАСТЕРУ»), and the card's
  button now reads «Перейти к бою».

## Consequences

- A phone with an older client ignores the `evening` word; nothing else depends on it.
- A second press of «На ТВ» on a long handout no longer re-sends the same picture: it turns the
  page, and the toast says which page of how many.
- A search that finds nothing as written now answers by stems, so it finds more; exact matches
  still come first.
