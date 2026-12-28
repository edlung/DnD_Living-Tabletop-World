# 0093. An evening is at the table: it is begun and ended, and reading is not logged

- Status: **Accepted** 2026-12-02 by the owner's «Делай 5, 6, 7, 14»
  (`reviews/OWNER_TABLE_SECOND_PASS_2026-12-02.json`, finding 7); every detail below is the
  session's (S) and stays the owner's to overrule.
- Amends: ADR 0082 (the evening's log: an evening was whatever the book did, cut by a pause of six
  hours) and ADR 0086 (the path's days come from the log).
- Context: the log wrote every story spread opened. A DM who read a scene ahead of the evening
  began an «evening»: the pace line counted («опережаете на 1 ч 15 мин»), «в прошлый раз» told of
  the preparation, and the path showed the day as a day the table played.

## Decision

1. **An evening begins by a press or by the table's first act.** «Начать вечер» stands in the pace
   line's place on an evening's opening and on a scene while no evening goes on. A picture put on
   the TV, a roll thrown on the table (the DM's or a player's heard) and a fight begun are what
   only a table does: each begins the evening by itself, and the scene open then is written first.
   _Superseded (2026-12-28, `work-orders/BOOK_COMFORT_2026-12-28.md`, proposal 5): only the DM's press begins
   an evening. A picture shown before it offers «Начать вечер» once; it, a fight and a roll leave no line._
2. **Reading is not logged.** With no evening on, a story spread opened and a note written leave
   no line; the table's sound tried is logged in an evening and begins none. The notes themselves,
   the marks «сыгран» and «Стол нашёл» are kept as before — only their log lines are an evening's.
3. **An evening ends by a press or by the pause.** «Закончить вечер» (the evening's ending spread,
   the log's slip) writes an end line; after it, or after six hours with no line, the book is read
   again. An ended evening is «в прошлый раз» at once.
4. **A try is taken back.** The book says «Вечер начат» when an evening begins, with «Это проба»;
   the log's slip takes any evening out by two presses («Это была не игра — стереть вечер»). Only
   the log's lines go: a fight tried stays a fight, the marks stay marks.
5. **Nothing leaves the device and nothing new is kept**: the end is a line of the log
   (`kind: 'end'`), the log's key and the state file are as before. Logs written before this stage
   read as before; their evenings that were readings can be taken out by 4.

## Consequences

- The pace counts from the moment the evening began, not from the first page read.
- A table that plays a whole evening with no TV, no roll on the table and no fight, and never
  presses «Начать вечер», has no log of it; the line «Вечер не начат» stands on every scene.
- A DM who tries a fight or the TV before the evening begins one, is told so, and takes it back.
