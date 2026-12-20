# Work Order — Offline Stage 1440: the evening holds

Authority: the owner's «Да, делай 1, 2, 3, 10» of 2026-12-02
(`reviews/OWNER_TABLE_EVENING_HOLDS_2026-12-02.json`), ADR 0088. Branch
`claude/offline-1440-evening-holds` from main `fd3ed9db`.

## Deliver

1. **A book that does not open says why.** Opening a book the device cannot reach (no network, not
   kept) shows the reason, what to do and the way back to the shelf, for the DM's book, the TV, the
   player's screen and the pages to print; never a screen that waits for ever. Without a network the
   shelf marks each book that was not kept. A shipped book the DM opens while there is a network is
   kept for the next time without one.
2. **The DM keeps a hero's hit points by hand.** In a fight, a hero whose phone says nothing (never
   heard, or silent for 90 seconds) gets «Вести хиты здесь»: damage, healing and temporary hit
   points as for a creature, the table hears the hit without the numbers, a hero at 0 keeps its
   turns. The numbers go from fight to fight of the book; the phone's next word takes them back.
3. **The book keeps the heroes** (ADR 0088). The card sends its hero's kept state to the table's
   book a moment after the player changes it; the book keeps a copy on the DM's device (in the
   table's state, so the state file carries it) and gives it back to a card that has nothing or an
   older state; the hero's page in the book says what it holds and «Забыть копию» drops it. The
   relay gets `POST …/kept` and `POST …/restore`. The card says where the hero is kept (a line at
   its foot), and in Safari on an iPhone or iPad a note under the header says what brings the hero back.
4. **The fight's slip on a narrow screen.** Where the slip stands under the map, a press on a figure,
   a face or a tool brings the slip into view; a press in the slip leaves the sheet where it is (it
   used to jump back to the top); the next turn goes back to the map.
5. Unit tests (the fight's rules, the copy's reading and the newer-wins rule, the relay's routes)
   and journeys (`tests/table/holds.spec.ts`, `tests/table/hero-copy.spec.ts`).

## Boundaries

No merge, no deployment (the relay's `hub.ts` and `server.ts` go with the client). Native apps have
no relay: there the DM keeps hit points by hand and the card says the hero is kept only on the
phone. Spells, a newcomer's way in, short adventures, the age rating, undo in a fight, hero
creation and a TV on another device are other stages, not authorized.
