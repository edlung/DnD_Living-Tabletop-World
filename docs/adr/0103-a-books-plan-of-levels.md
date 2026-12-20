# 0103. A book's plan of levels: every evening has its level, and an ending says when to rise

- Status: **Accepted** 2026-12-02 by the owner's answers on queue 3
  (`reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`: «С 3-го, рост по вехам», then «Сначала уровни и
  бои»; finding 3 of the second readiness pass). Every detail below is the session's (S) and stays
  the owner's to overrule.
- Amends: offline Stage 1310 (the table's level), Stage 1520 (an evening's level by the book).
- Context: three books — the three of twelve evenings — said at which level each evening is
  played. The other fifty said nothing: the DM's title page had the level's «+», and nothing told
  when to press it, so a table stayed at the third level to the end.

## Decision

1. **Every evening of every book has its level** in the pack (`chapter.level`). A book that says
   it for every evening keeps its own; for the others the builder makes the plan
   (`scripts/table-packs/level-plan.ts`): the heroes begin at the level the book is written for —
   the third — and rise by milestones, twice in a book of up to nine evenings and three times in a
   longer one, the evenings shared evenly. Eight evenings: 3, 3, 3, 4, 4, 4, 5, 5. Six: 3, 3, 4,
   4, 5, 5.
2. **An evening's ending before a rise says so** («Новый уровень»: what the heroes gain, and to
   tell the table it is their reward) with the press that raises the table's level. The next
   evening's opening keeps its own reminder (Stage 1520) for a table that did not press.
3. **A rise is the DM's press, never the book's own act**: the book cannot know the evening was
   played to its end. The cards on the relay follow the table's level, as before.

## Consequences

- The three books of twelve evenings keep the plan their authors wrote — two rises, to the fifth
  level — though the owner's rule gives a long book three: their evenings' own words («после
  спокойной ночи ведущий может предложить уровень 4») name those levels. Changing them is a
  change of the books' text.
- The fights (Stage 1640) are counted for the level each evening is played at.
- A table already past a book's plan sees «Стол уже на N-м уровне» and nothing to press.
