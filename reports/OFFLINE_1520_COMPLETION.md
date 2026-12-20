# Offline Stage 1520 — the book shows what its pack already says: completion report

Authority: `reviews/OWNER_TABLE_SECOND_PASS_2026-12-02.json`, work order
`work-orders/OFFLINE_1520.md`. Branch `claude/offline-1520-book-shows-what-it-knows` on
`claude/offline-1510-fight-on-its-scene`.

## What was missing

The packs carried texts no page showed: in all 53 books the four turns beside the main road
(`routes`: the decision, a refusal, an early discovery, a fight lost); in the three books for 8+
(36 evenings) the evening's length, its level by the book, a puzzle with three hints, the gains and
the rest. A check with several ways (116 scenes of 1,323) showed the first way's difficulty only,
and an ability check or a saving throw (84 options) could not be called on the TV.

## What changed

- **The turns** (`dm/forks.ts`): «Если герои откажутся от дела» on the first evening's opening;
  «Если герои проиграют этот бой» in the fight's card on its scene and on the fight's page; «Если
  стол сам сложит улики» (with the clues' names and the inference) and «Решение, к которому ведёт
  книга» on their evenings' endings. Each closed until pressed; the next step names its place.
- **The evening's own facts** (`dm/evening-extras.ts`): «Вечер по книге: … · Уровень героев по
  книге: N» under the goal; when the table's level is lower, «Поднять уровень стола до N» (the
  level press of Stage 1310 with a named level); «Загадка вечера» with «Подсказки и разгадка»;
  «Что стол получает» and «Отдых» on the ending.
- **A check's ways**: one way keeps the heading's difficulty and the wide call button; several are
  rows 44 px high, each with its difficulty, and a press on the row calls that roll on the TV.
  `callTitle` reads the call from the button: a skill, an ability, a saving throw.
- **Search** (`dm/find.ts`): the turns and the evening's puzzle, gains and rest.
- Types in `data.ts` (`Routes`, the chapter's new fields); styles `styles/evening-extras.css`.

## Checks

- Unit tests `dm/forks.test.ts`: each turn on its own page and nowhere else, the place and the
  clues named, the book's text escaped, a book without turns; the ways of a check, the call's
  title, the search text.
- Journey `tests/table/book-knows.spec.ts` (Chromium and iPad WebKit): the seventh evening's facts,
  puzzle and the press that raises the table to level 4; the sixth evening's gains and rest; the
  first evening's refusal, no fight at the feast, two ways of a check with a call on the TV, the
  fight at the gate with its defeat, the discovery, the last evening's decision, the search.
- Seen at 766 × 799 in the preview: the evening's opening, the puzzle open, the check's rows, the
  fight's card with the defeat open.
- The full validation and the layout audit are run once for the stack of Stages 1510–1540 and
  reported with the last one.

## Limits

- A defeat is written for one fight a book (53 of 175); the other fights say nothing of losing.
- The level, puzzle, gains and rest exist in three books; the other 50 gain the turns and the
  checks' ways only.
- The printed memo does not carry the new texts.
