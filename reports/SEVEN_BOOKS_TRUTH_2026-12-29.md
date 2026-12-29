# Seven books: the short truth, the order of steps, the things on the table (2026-12-29)

Follows `work-orders/BOOK_COMFORT_2026-12-28.md` (pull request 326), which left this to the books' texts. Books: `ash-tithe`, `broken-wheel`,
`counterfeit-spring`, `rain-bureau`, `ravenford`, `red-dune-post`, `thorn-abbey`. Each was read from the first line to the last by a reader of its own; every
finding was quoted with its address, and the session's drafts of the truth were tried against the book by the same reader.

## The truth

Each master sheet now has the paragraph «Правда. …» that «Вся правда» begins with. It says only what the book says.

- What the check caught in the drafts: in `broken-wheel` Дорн sold the guard's blindness for two shares of five, not «пошлину моста», as the evening's own note
  said against the letter read at the table (the note is mended too); in `ravenford` one scribe laughed, not the guild, and the fire began from the guild's lamp;
  in `ash-tithe` Верал has not been the commander every year; in `rain-bureau` Лев sits in the cafe on two of the four days only.
- `thorn-abbey`: the section «ТА НОЧЬ» told half of it. Its facts now stand in «ПРАВДА» and in one shorter line «ТА НОЧЬ». `red-dune-post`: the line «Два слова» gave its
  story to «Правда» and keeps the two words.
- `scripts/table-packs/truth.test.ts` holds a truth for all 55 books. A sheet may be 4,000 signs long (`apply.py` refused over 3,800, though several sheets already were longer).

## Steps that stood in an awkward order: mended

64 scenes and openings and four evening notes. Most are moves; words changed only where a move could not help, and then with the scene's own words.

| Book               | Scenes                                                                    | What tripped the master                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| ash-tithe          | 2.1, 3.3, 4.2, 7.1, 7.2, 7.3; notes of 6 and 7                            | the stake of a roll explained after the roll; the answer to the frame's last words six steps later; «рамку не читайте» under that frame     |
| broken-wheel       | 1.3, 1.4, 1.8                                                             | memories after the timer of the deeds; the warned heroes placed after the fight was called; «ещё до чтения» after the reading               |
| counterfeit-spring | 2.3, 3.1, 3.2, 4.1, 6.1, 6.2, 6.3, 7.0, 7.2, 8.0, 8.3; note of 7          | signs told before the roll that finds them; an early phone call in the sixth step; Нина speaks to Тамара before she comes in                |
| rain-bureau        | 1.1, 1.2, 2.1, 2.2, 2.3, 3.2, 3.3, 4.2, 5.1, 5.2, 6.2, 7.0, 7.2, 8.1      | the result before its roll; «до чтения», «до пуска», «проверка не нужна» after them; the case on the ceiling never described                |
| ravenford          | 1.5, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4                                         | the evening's last reading before the scene's closing words; how to change a frame told after it                                            |
| red-dune-post      | 1.1, 2.3, 3.2, 5.1, 5.3, 6.2, 6.3, 8.1                                    | an answer before the card that raises the question; «до того, как она вычеркнет» after «и вычёркивает»                                      |
| thorn-abbey        | 1.1, 1.3, 2.1, 2.2, 2.3, 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 6.2, 7.1, 7.2, 7.3 | «Остальным, пока…» after the roll and its outcome; the hour before dawn after noon; signs for a silent night agreed after the silence began |

`apps/table/src/grimoire/looks/thorn-abbey.ts` follows: its paintings are tied to the numbers of steps.

## The things on the real table

«Что понадобится сегодня» had no place for them. It now shows the sentence «Приготовьте: …» of the evening's note (`thingsFor`), a habit `acorn-express`, `white-ash`,
`clockwork-carnival` and `small-banner` already had, and the line «ПОД РУКОЙ» of a one-evening book. In the seven books 38 of the 44 evenings say what to prepare; the other six need nothing.
Five people who enter in a step were missing from «Придут» and are added: Боривей, Ольх and Аксинья in `ash-tithe` 6, Верал in 8, Рада in `thorn-abbey` 2.
In the same list «5 сцен, Около двух часов … избежать..» lost its capital and its second full stop.

## Doubtful, left as they are

By scene and step, numbers as before this change and as the script counts them (the page prints one more: its 1 is the boxed text). A word on each: the whole list with quotes is in the notes of the session.

- **ash-tithe**: 1.1/13 the only roll after the whole fight branch; 1.3/3–5; 2.1/5–6; 2.2/8–9 the guard; 3.1/14–15; 3.2/1; 4.1/7 gives the answer away; 4.1/8–9; 5.1/8; 5.2/3; 5.3/3 and 11;
  6.1/8; 6.3/2 names the hidden man four steps before the roll that finds him; 6.3/4, 11, 12–14 the price after the answer; 7.2/1; 7.3/11 before the roll of 12; 7.3/19–20;
  8.1/1–2; 8.2/2–3; **8.2/4–5 the neighbour names the bad sack, then the roll is to find it** (content, no move mends it); 8.3/10–11.
- **broken-wheel**: 1.2/1–2 and 4–5; 1.3/1 the pot falls before Савва's confession; 1.3/19; 1.6/5–6 the forgery made after it is handed over; 1.6/13–14; 1.7/3.
- **counterfeit-spring**: 1.3/3–6 the messenger stands outside and hears inside; 2.1/2 and 5; 2.2/8 and 9; 2.3/3 the find tells the third evening's secret; 3.2/3, 6–7; 3.3/8; 4.1/13–15; 4.3/8;
  **5.1/11 Сухов comes in before the decision** (perhaps meant so); 5.2/8; 5.3/2–9; 6.3/2–3; 7.1/15; 8.3/14–19 the epilogue goes a month ahead and back.
- **rain-bureau**: 1.1/5; 1.2/3 and 6; 1.3/10; 2.1/8–9; 3.1/9 and 11; 3.2/6–13 Лев must have left; 4.1/8; 5.1/8–9; 6.1/1 and 13; 7.1/1; 8.1/6–8 and 16; 8.2/4–11; 8.3/6.
- **ravenford**: 1.1/2–3; 1.4/1–2 Хрык answers before the roll; 2.0/1 and 6; 2.1/4; 2.4/12–13; 3.1/8, 9, 11; 3.4/1.
- **red-dune-post**: 1.1/6; 1.2/3; 1.3/4–5; 2.1/5; 2.2/3–4; 3.1/4–5; 3.2/1–2; 4.2/7; 4.3/6; 6.3/1 and 7; 7.1/3–4; 7.3/1, 2, 7; 8.1/8–10 nobody asks for the decision; 8.2/8–12; **8.3/2 the three signs of the
  cup, on which 3–7 depend, are counted in no step**; 8.3/9–11.
- **thorn-abbey**: 1.3/11 and 2.3/9 «после конца вечера» before that end; 2.0/1–2; 2.3/10; 4.1/3; 4.2/8; 4.3/4–5; 5.2/9; 6.3/2; 7.1/12; 7.2/11; 8.2/1–3; 8.3/16–17.

## Found beside, not touched

- **A scene's `text` is never on the master's page once the scene has steps**; only the search reads it. What stands there alone is lost to whoever leafs through: the twins' arrival (`red-dune-post`
  3.1, 3.2), the count of fingers (8.2), the visitors' book (`counterfeit-spring` 2.1). A few scenes of these books were mended with such words; the other 48 books were not looked at.
- «Остальным, пока…» stands after the roll in four more books: `seventh-negative` (22 steps), `velvet-ledger` (21), `cedar-tournament` (17), `paper-sea` (16).
- The books against themselves: `red-dune-post`, Пётр «с ведром» and «с пустой лейкой»; `rain-bureau` 7.3/13 says «завтра» on Sunday noon, 3.3/7 keeps a day secret and names it, the lint of the case never comes to evening 3;
  `ash-tithe` 2.2/9 leaves two people under the shed, 11 leaves three; `thorn-abbey` counts the marks on evening 7 by the sheet, at the end of 6 by the steps.
- Papers used again on a later evening are not in that evening's list: `counterfeit-spring` 2, 4, 6, 7, 8 (the receipt, the three orders, the joint sheet), `ravenford` 2 and 3 («Приготовьте» names them), `thorn-abbey` 8.

## Checks

Prettier, ESLint, types, context budget, the text audit and its tests, 1,704 units in the two halves of the suite, `studio-pages` and `editions` checks, the floor, the packs of nine books and the client's
build. The page «Вся правда» and the list «Что понадобится сегодня» of the seven books were looked at at 1440 × 900 and 390 × 844. Eight of the
moved scenes were opened in the book: the steps stand as meant and the abbey's paintings with their steps. Journeys that touch these pages, the sheets, the steps,
the paper, `broken-wheel` and `ravenford`: 124 in Chromium and on the iPad's WebKit, all passed; the rest of the suite is left to CI. Nobody has played the scenes in their new order.

Pull request 324 changed one field of `fixtures/campaign-library/ravenford/book.json`, a file of one line, and came first. The two were joined field by field: its words of the
fire's book stand beside the seven scripts, the two notes and the sheet of this change.
