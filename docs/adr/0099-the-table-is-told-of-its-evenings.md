# 0099. The table is told of its own evenings: words on the TV and a chronicle on paper

- Status: **Accepted** 2026-12-02 by the owner's «Да, слить и дальше»
  (`reviews/OWNER_TABLE_PLAYERS_EVENING_2026-12-02.json`, finding 15 of the second readiness pass);
  every detail below is the session's (S) and stays the owner's to overrule.
- Amends: ADR 0082 (the evening's journal), ADR 0093 (an evening is begun and ended), ADR 0087
  (printing), ADR 0092 (a TV on another device), plan §3 (what the TV shows).
- Context: the journal and «в прошлый раз» were the DM's alone. An evening began with nothing for
  the players to look at — the DM retold last time from memory — and ended with the cover. The
  journal could not be printed, and a book's last evening ended like any other.

## Decision

1. **A new thing the TV shows: a card of words** (`TvView` kind `told`): a mark — «В прошлый раз»,
   «Итог вечера» or «Конец истории» — a title, at most six lines of at most 120 characters, and a
   place whose picture stands dimmed behind them (the book's cover when there is none). The words
   ride in the state itself, so a far screen (ADR 0092) shows them with no journal of its own; its
   reader checks the mark, the lengths and the place's key like every other view.
2. **The words are made from the journal, and only from what the table itself saw**
   (`dm/told.ts`): the scenes it played by their own names, the fights by name, how long it sat,
   how many dice were thrown on the table, and for the whole story the evenings and the heroes'
   names. Never the DM's notes, who fell in a fight, a roll's number or anything of the book's text.
   A scene only opened while reading was never in the journal (ADR 0093), so it cannot be told.
3. **Where the DM sends them**: «Напомнить столу на ТВ» beside «в прошлый раз» in the journal's
   slip; «Итог вечера на ТВ» in the slip while an evening goes on and on an evening's ending; and
   «Конец истории на ТВ» on the ending of the book's last evening. Each is the book's ordinary
   press that shows a view, so telling «в прошлый раз» is a table's act and begins the evening.
   A button is not drawn when there is nothing to tell.
4. **The journal prints as «Хроника»** (`#print-<book>`, off until chosen, unavailable before the
   first evening): the story's count, then each meeting with its date, length, scenes, fights and
   dice — the same words as the TV's, so it is the table's keepsake and not the DM's log.

## Consequences

- The journal's own slip is unchanged in what it shows the DM, notes and all, and still says it is
  seen by the DM only; a line under the new button says what goes to the TV.
- A card shown is a line of the journal («На ТВ: В прошлый раз»), as every view is.
- The relay is unchanged: a state with a card is about 1.5 KB at most, under its 4 KB.
- No pack changes: a book has no written epilogue, so «Конец истории» is the table's own count.
  A written epilogue would be queue 3's work on the books themselves.

## Alternatives considered

- **Sending the journal to the TV and choosing there what to show**: the DM's notes would cross to
  the table's screen and to the relay.
- **A marker in the state («show last time») with each screen reading the journal**: a far screen
  has no journal.
