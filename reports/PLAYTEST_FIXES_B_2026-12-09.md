# Playtest fixes, findings 12–28 — completion report

Owner record `reviews/OWNER_TABLE_PLAYTEST_B_2026-12-09.json` («дальше по плану», read by the
session as section B of the playtest's report); findings in
`reports/PLAYTEST_BROKEN_WHEEL_2026-12-09.md`; work order
`work-orders/TABLE_PLAYTEST_FIXES_B_2026-12-09.md`; decisions in ADR 0112 (proposed). Four pull
requests stacked from main 097db17a: 232, 233, 234, 235 — merged 2026-12-09 on the owner's «Да,
сливай» (main 81e4a8c9) and deployed the same day on his «Да» as static release 21c57d4e (the
journeys of findings 1–28 pass against the site, 52 of 52 in Chromium and iPad WebKit).

## What changed

| №   | Finding                                                               | Now                                                                                                                                                                                                          |
| --- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 12  | The fight's summary counts wrongly, a hero's damage is credited oddly | The summary counts what came off each side, who fell and who is up again; «Чей урон» on the slip says whose rolled damage is being given                                                                     |
| 19  | Targets mix sides; faces run off the strip; a far move is silent      | Opponents first, then «Свои»; the strip says «ещё N ›»; a move beyond the speed asks first                                                                                                                   |
| 25  | The Heroes page shows hit points of the pack, not of the phone        | «24 / 31» from the phone's copy, repainted as it changes                                                                                                                                                     |
| 13  | Ending an evening is five separate presses                            | «Закончить вечер»: played, the ribbon, «Итог вечера» on the TV, the phones told; the separate steps under «По отдельности»                                                                                   |
| 14  | «Итог вечера» is thin                                                 | Time at the table and rolls, scenes, fights, clues, what was decided, up to three moments; two columns when long                                                                                             |
| 15  | Consequences and rewards are only read                                | «Так вышло» marks a consequence; «Выдать столу» hands the reward's line and coins to every phone                                                                                                             |
| 16  | A rest is far from where the book names it                            | «Объявить отдых» on the step that names a rest, on the ending page and in the TV's menu                                                                                                                      |
| 17  | A slip stays open with the same button after sending                  | It says what was sent, clears its fields, and its button becomes «Готово»                                                                                                                                    |
| 23  | A trial roll begins the evening                                       | A roll alone does not; a TV picture and a fight still do, with «Это проба»                                                                                                                                   |
| 18  | The TV is not readable from the sofa                                  | A handout upright at 4 % of the height, page by page; the roller's name and the formula from 3 %; short names on the fight's strip and on the figures; a solid backing under a roll                          |
| 21  | The hero's code is small, its large window hard to close              | The code opens large from the portrait and from «Код игроку»; a dark «Закрыть»                                                                                                                               |
| 24  | The card leaves at one touch; bare icons; attacks at 0 hit points     | «Сменить героя?» first; «Пауза» and «Звук» named; attacks dimmed at 0 with the reason                                                                                                                        |
| 26  | Night: pale labels; «Закрыть» of a throw over «Ночь»                  | The fight's tiles are dim glass (their labels pass 4.5:1); the page is deaf for half a second after a throw closes                                                                                           |
| 20  | Search by the exact string; the roles note under the books; lengths   | Search by a word's stem on the shelf and in the book; «Таких книг на полке нет» with «Сбросить»; the roles above the books; «8 вечеров · по 3 часа»                                                          |
| 22  | The title page's way in is under the fold                             | «Открыть вечер первый» and «Ведёте впервые?» at the top; a page with more below fades into its folio                                                                                                         |
| 27  | Wording slips                                                         | «−1 хит», «−2 хита»; the pause out from under the crosses; «N игроков и мастер»; page numbers in the contents; «Улики здесь» by the scene; «Перейти к бою»; 1к6 and «МАСТЕРУ» in «Ночь в «Сломанном колесе»» |
| 28  | «На ТВ» without a name; typed text in the hand                        | «На ТВ: Письмо Руны» for a screen reader; the note's field and the slips' fields in upright type (the note on the page keeps the hand)                                                                       |

## Choices the session made (the owner's to overrule)

1. **«Дальше по плану» = findings 12–28.** The owner named no numbers; the report's section B was
   the only plan left open.
2. **Finding 23 is narrower than proposed.** Only a roll stopped beginning an evening: a DM who
   forgets «Начать вечер» would otherwise lose the journal of a whole evening.
3. **Finding 12's «чей урон».** The playtest's exact path to the wrong credit was not recovered;
   the slip now asks whose damage it is instead of guessing.
4. **The moments in «Итог вечера»** (a twenty, a hero back on their feet) widen ADR 0099's
   wording; who fell still stays in the journal.
5. **Long handouts go page by page** rather than in smaller type: 127 of the library's 469
   handouts take two pages or more.
6. **Short names take the first word.** A name that begins with an adjective is cut to it.
7. **«Выдать столу» sends the reward's line as a note**, with coins typed by the DM: one reward
   line of 108 in the library names coins.
8. **«Заметка» was not over the text**: the text ended at the folio with no sign of more. The
   fade answers both that and "below the fold".
9. **The roles note above the books is compact**, so the books stay within the first screen on a
   tablet and one scroll away on a phone.
10. **A book's data is shown in the table's words, not rewritten** (lengths, the agreements, the
    party's line, clues by scene). Only «Ночь в «Сломанном колесе»» was corrected in place.

## Waits for the owner

- **«Ведущий» in the books.** The books call the DM «ведущий» (about 900 places in 54 books), the
  table says «мастер». A replacement needs a text pass with the library's tools and a look at
  each participle («ведущий к пристани»). Not done.
- **«Карточка боя — на странице стола»** stands in every book's steps (about 175 places) and is
  true to the book's «Стол» page; the card's button now reads «Перейти к бою». Rewording the steps
  is the same kind of pass.

## Checked

- `pnpm run typecheck`, `pnpm run lint`, `pnpm run context-budget` (530 files, none over target),
  400 unit tests of `apps/table`.
- All 314 table journeys in Chromium and iPad WebKit on the top of the stack, the four new
  `tests/table/playtest-b-*.spec.ts` among them.
- After the fixes that CI asked for (below): every CI step run locally on the final top
  (`scripts/ci-local.sh` on 6f8c6139 — 640 unit tests, the floor, 316 journeys), hosted CI green on
  all four pull requests, and main 81e4a8c9 holds exactly that tree (no difference).
- `pnpm validate` on the top of the stack (3aa630c4): green — format, lint, typecheck, context
  budget, 640 unit tests, the build, the old-browser floor (`table:floor`), 314 journeys. The first
  push of pull request 234 failed that floor in CI (a lookbehind in `handout-pages.ts`); fixed in
  4c01a9d8 with the same cuts on all 1826 paragraphs of the library's handouts.
- Looked at, with the layout audit's measurements: the TV at 1280 × 720, 1920 × 1080 and
  1024 × 768 (every page of the longest handout, a roll over it, a fight); the card at 390 and
  320 (the question, 0 hit points); the book at 1440, 1280 and 766, day and night (the title
  page, the Heroes page and the large code, the fight's slips, the note); the shelf at 1440, 766
  and 390 and its empty search.

## Found by CI after the pull requests were opened

- **A far move closed the target list** (pull request 232). With the acting figure dragged past
  its speed while a target was being chosen, the word about the move replaced the slip; whether
  it happened depended on the initiative's luck, so the journey failed now and then. The word now
  stands over the list (`dm/fight-drag.ts`, `targetSlip`); a journey covers it.
- **«Мои герои» journey** (pull request 234) went on before the second hero's card was up; it now
  waits for that card. A fault of the journey, not of the table.
- **The shelf's journey** (pull request 235) adds «Ночь в «Сломанном колесе»» from a file, and CI
  built only two books' files; the one-evening book is now in CI's list.
- Repeating the phone journeys a dozen times in a row runs into the relay's limit of posts per
  address (150 a minute) and loses words; one run of the whole set stays well under it.

## Not checked

- A real TV, tablet, phone or a phone's camera on the hero's code.
- A screen reader's own reading of the named buttons (the names are asserted by the journeys).
- The audit's remaining notes on screens this work did not change (the bookmarks' stacked icons,
  the dice buttons without an edge) are left as they were.
