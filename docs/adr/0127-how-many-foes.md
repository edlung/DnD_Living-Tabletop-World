# ADR 0127 — How many foes a party meets

Status: Accepted (the owner, 2026-12-25: «насчет врагов нужно чтобы ты расчитал необходимое колличество под колличество игроков»;
the numbers and the rule below are the session's and stay the owner's to overrule). Amends ADR 0104, whose fourth point said that the
number of foes stays as the edition wrote it.

## Context

The app counts every fight for the party that plays it (ADR 0104): the foes' hit points and blows are made so that an ordinary fight
costs a third of the party's hit points and the book's last more than half. How many foes stand there it takes from the book. 108 of
the shelf's 180 fights follow one row, 2/3/3/4/5/6 foes for three to eight heroes; the other 72 were written each in its own way, some
with more foes than heroes, one with nine for seven heroes and eight for eight.

Besides, the pack's builder kept one list of people for all party sizes. Where a bigger table numbers its foes otherwise (four guards
and three carters instead of three and three), the fourth guard came to the table as a carter, with the carter's name, strength and
picture: 16 people in seven books. The same list gave every bigger table the strength of the first three foes from the table of four
and of the rest from its own edition: in 162 fights foes of one kind had different hit points, and the fight's leader was the last of
them instead of the first.

## The count

`scripts/fight-dice` rolls a fight thousands of times with the app's own numbers. A plain fight to the end, seven blows of ten on the
most wounded foe, a cleric's three healings; no aim, no ground, no spells but the ones the count knows. The share of ordinary fights
in which at least one hero falls, on the 108 fights of the common row (in percent; the best number of two and more in bold):

| heroes | 1 foe | 2      | 3      | 4      | 5      | 6      | 7      | 8   |
| ------ | ----- | ------ | ------ | ------ | ------ | ------ | ------ | --- |
| 3      | 18    | **23** | 26     | 25     |        |        |        |     |
| 4      | 22    | 25     | **20** | 32     | 31     |        |        |     |
| 5      | 30    | 35     | **30** | 33     | 42     | 41     |        |     |
| 6      | 41    | 37     | 41     | **36** | **35** | 49     | 51     |     |
| 7      | 56    | 46     | 50     | 48     | **43** | **42** | 53     | 59  |
| 8      | 65    | 53     | 47     | 55     | 50     | 45     | **43** | 59  |

The row the books already had lies at the bottom of the risk for every size. Two things are bad: as many foes as heroes or more (a
fight grows longer, and each foe strikes one heavy blow instead of two light ones), and one foe against seven or eight.

## Decision

1. **Three foes for four heroes**: 2/3/3/4/5/6 for three to eight heroes. The 108 fights stay as they were.
2. **A crowd is at most one fewer than the heroes.** Never more foes than heroes at a table of three and more.
3. **A bigger party never meets fewer foes.**
4. **One great foe** may stand alone at any size when the story has one of him, above all in a book's last fight; to seven or eight
   heroes he is the more dangerous for it.
5. **A fight with rules of its own is judged by them, not by the dice**: the siege's last fight in «Корона Последнего Угля» (the foes
   pull heroes off the steps and hardly strike), the ambush on the planks in «Завещание Пепла» (one of its foes fights nobody).
   `foe-count.test.ts` names the fights allowed to have more foes than heroes.
6. **A key is one person at every party size**, and his picture hangs on the key. The builder reads each size's own people, so foes of
   one kind are equally strong again and the leader is the same one at every table; the whole strength of a fight moved by 2.8 percent
   at the most.

Eleven fights of nine books changed, 29 of their party sizes; in them the chance that a hero falls went from 50 to 35 percent on
average.

| book, fight                                                          | heroes: foes before → now                      |
| -------------------------------------------------------------------- | ---------------------------------------------- |
| «Свадьба двух гор», «Пыльники над следами»                           | 3: 3→2, 4: 4→3, 5: 5→4, 6: 6→5, 7: 7→6, 8: 8→7 |
| «Караван Белой Ночи», «Стая у брода»                                 | 6: 6→5, 7: 7→6, 8: 8→7                         |
| «Последняя Орбита», «Строка первая»                                  | 5: 6→4, 6: 8→5, 7: 9→6, 8: 8→7                 |
| «Вдовы соляного моря», «Ночные гости»                                | 3: 4→3, 4: 5→3, 5: 6→4, 6: 8→5, 7: 9→6         |
| «Стеклянная Республика», «Белые нитки у сада»                        | 6: 6→5, 7: 7→6, 8: 8→7                         |
| «Тайна Лунной Жемчужины», «Копия уходит в воду»                      | 3: 4→3, 4: 5→4                                 |
| «Корона Последнего Угля», «Вылазка к Жаровне», «Гвардия в проходной» | 7: 8→7                                         |
| «Корона Последнего Угля», «Пролом у Угольной башни»                  | 6: 7→6                                         |
| «Завещание Пепла», «Канат Верёвочной»                                | 5: 6→5, 7: 8→7                                 |
| «Атлас Небесных Островов», «Абордаж „Белого Кречета“»                | 6: 7→6                                         |

## Consequences

- A writer of a new or reworked book takes the row of point 1, or runs `node scripts/fight-dice/cli.ts <book>` and says why not.
- The words of the nine books give the new numbers; `editions/illustrated` keeps the old ones, as it does every old text.
- Three portraits were painted for people who had none of their own (a second docker, a second pathfinder, a third voice in the
  wall); the others borrow the picture of another man of the same company from another fight of the book.
- Seen on the way and left to the owner: with three or four heroes the last fight of a book is lost by dice alone in 13–17 fights of
  a hundred, with six to eight heroes in 5–7. That is the strength of the fight (`TARGET` in `balance.ts`), not the number of foes.
- **No fight has been played at a table with these numbers.**
