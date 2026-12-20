# 0101. Who plays: a hero's gender, the three a book offers first, and the DM's pick

- Status: **Accepted** 2026-12-02 by the owner's answers on queue 3
  (`reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`): «двое игроков никогда не будет. минимум три —
  два мужского пола, 1 женский. Ну и когда количество растет, то пол уже труднее предсказать».
  Every detail below is the session's (S) and stays the owner's to overrule.
- Amends: offline Stage 1300 (a book's party sizes), plan §5 (the heroes).
- Context: a book carried one fixed party for each number of players. Of the 43 books with a table
  of three, seven offered two men and a woman and the other 36 two women and a man. A book has
  seven or eight heroes (three books have four), but a table could play only the ones its number
  was written with.

## Decision

1. **A hero's gender is written beside the book's editions**
   (`campaigns/<book>/assets/table-editions/heroes.json`, `heroes.<key>.gender`: `m` or `f`), for
   all 392 heroes, and carried into the pack. It was read from each hero's name and description
   (the feminine and masculine words, the verbs in the second person) and, for five heroes whose
   words did not say, from the portrait. The file is where later stages write what else the table
   knows of a hero and no edition says.
2. **The three heroes a book offers first are two men and a woman** (`apps/table/src/who.ts`
   `twoMenOneWoman`): the book's own trio when it already is, otherwise with as few changes as it
   takes — a hero of the gender there is too much of steps aside for one of the other, of the same
   class when the book has one, else of a class the trio lacks. Every one of the 53 books can
   field such a trio.
3. **For any number the DM picks who plays** («Кто играет» on the title page): every hero of the
   book, the ones at the table pressed; a press takes a hero in or out while the number stays one
   the book is written for, and the number of players follows the pick. Another number chosen by
   its button brings the book's own heroes for it. The pick is kept with the book's state
   (`who:<book>`), a group of players its own (ADR 0098).
4. **The fights follow the number, not the names**: an edition's fights are balanced for how many
   play, and a fight's seats go to the heroes at the table (`who.ts` `seated`): a hero the book
   wrote the fight with keeps the seat while at the table, the others take the seats left empty. Nothing in a book's text names the heroes of a party (a chapter's spotlight speaks of
   kinds of players), so any heroes of the book can sit at the table.
5. **No table of two.** The least a book is written for stays three.

## Consequences

- With four or more the book offers the party it was written with; the genders there are whatever
  the pick makes them.
- A hero the DM takes out keeps the card's state on the phone that opened it; the book just does
  not count that hero at the table.
- To change one hero for another the DM adds the new one and then takes the old one out — two
  presses, the fights for one more player in between.
- A gender read from words can be wrong for an invented name; it changes only which three are
  offered first, and the DM's pick overrules it.
