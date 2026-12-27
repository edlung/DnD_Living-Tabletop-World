# ADR 0128 — A book for these players

Status: Accepted (the owner, 2026-12-27: «Сделай описание для книг чтобы мастер видел что лучше выбрать для определенного состава
игроков»; the shape and the words below are the session's and stay the owner's to overrule).

## Context

The shelf knew of a book its number of players, its age and its evenings. A table of four was offered 45 books of 55, each as a cover
with «3–8 игроков», and nothing told a master which of them suits these four. The books themselves say much of it (what changes for
three or for eight, what to agree on beforehand), but inside, after a book is chosen.

## Decision

- **Every book of the shelf has six things said of it** in `campaigns/interface/table-fit.json`: the tables it plays best at (`best`),
  what it is good for (`want`, one of nine wishes), whom it suits (`for`), when to take another (`not`), what changes at a small or a
  large table (`at`), what it asks of its master (`master`). They are written by hand from the book's own advice for each size, tone and
  boundaries, and hold nothing the pitch does not say, because players see the same shelf.
- **The sentence over the shelf has a third word**: «Нас четверо, младшему 12 лет, хотим разгадать тайну». Once a number, an age or a
  wish is chosen, the books stand with their words beside them: «Лучше всего вчетвером» first, then «Тоже подойдут», then those written
  for a smaller table. A title typed in the field is still looked for among the covers.
- **The sentence waits** while the master looks into a book and comes back, and is over once an evening was opened.
- **The title page** says the same under «Кому подойдёт» until the first evening is played; LTW Player does not show it.
- The words travel in the pack (`fit`), so a book put on the shelf from a file has them. An older pack or a story of the master's own has
  none: it stands with its pitch and is not offered for a wish.

## Consequences

- A new book needs its six things: `scripts/table-packs/fit.test.ts` fails without them, and checks that they name only the book's own
  tables, that the smallest and the largest table have a word, and their length.
- When a book's advice for a size changes, its `at` and `best` are read again by hand: no check compares their meaning.
