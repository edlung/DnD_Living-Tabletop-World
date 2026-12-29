# 0088. The table's book keeps a copy of each hero's state

- Status: **Accepted** 2026-12-02 by the owner's «Да, делай 1, 2, 3, 10»
  (`reviews/OWNER_TABLE_EVENING_HOLDS_2026-12-02.json`); every detail below is the session's (S) and
  stays the owner's to overrule.
- Amends: ADR 0077 and 0084 (the relay passes two more messages: a card's kept state to the book,
  the book's copy back to the cards), ADR 0078 §4 (a hero's hit points in a fight may be the DM's
  own when no phone tells them) and `ARCHITECTURE_INVARIANTS.md` 6 and 7.
- Context: a hero's hit points, purse, found things, uses and level live only in the browser of the
  player's phone. Safari clears a site's data after seven days without a visit, and a table that
  meets once a week or less loses them between evenings; a new or borrowed phone starts the hero
  anew. The warning stood only on the shelf, which a player who opens a QR code never sees. And a
  hero whose player has no phone, or a table with no network, had no hit points in the DM's fight.

## Decision

1. **The card sends its state to the book.** A moment after the player changes the hero, and when
   the phone reaches the book again, the card posts its kept state with the level and `at` — when
   the player last changed it, by the card's own clock and never going back. A card with nothing of
   the player's posts no state at time 0: «I have nothing».
   Four seconds after the book heard a state the card says it once more (2026-12-25): the relay
   counts the book's line, and a word that comes while the book, drawn anew, closes one line and
   opens another is counted and lost. The book takes the same word twice as one.
   A word that did not arrive — no answer in time, or nobody listening — goes again after 3, 6 and
   12 seconds, the hero's path (ADR 0114) too; after that the link's own beat of 30 seconds takes
   over (2026-12-29: until then a missed word waited for that beat, up to half a minute).
2. **The book keeps a copy on the DM's device**, per book and hero, in the table's state (so the
   state file carries it), and **the newer state wins**: the book keeps a card's newer state, gives
   its copy back over the cards' side of the room to a card that has nothing or an older one, and
   does nothing when both are the same. The card takes a copy only when it is newer than its own,
   keeps the DM's conditions it holds, and says once that the book gave the hero back.
3. **Nobody trusts the relay or the other side.** The relay checks the envelope (book, hero, level,
   time, an object under 16 KiB) and passes the state as it is; the book and the card each read
   every field anew — known keys, small whole numbers, short texts, known conditions — and take only
   their own book's heroes. A long list of found things loses its oldest entries in the copy, never
   on the phone. The relay still stores nothing.
4. **The DM sees and drops it.** The hero's page says what the book holds and since when; «Забыть
   копию» drops it (a new table with the same book). The card's foot says where the hero is kept;
   in Safari on an iPhone or iPad a note says what brings it back: the book's QR code when the phone has
   joined a room, else writing it down or the printed sheet.
5. **Hit points by the DM's hand.** In a fight a hero whose phone never spoke or fell silent for 90
   seconds can be taken over: damage, healing and temporary hit points as for a creature, carried
   from fight to fight of the book. The table hears the hit without the numbers, as before; the
   phone's next word takes the hit points back.

## Consequences

- Deploying needs the relay's new routes with the client. Without a network, and in the native apps
  (no relay), nothing is copied: the card says the hero is kept only on the phone, and the DM keeps
  hit points by hand.
- A hero's state now leaves the phone for one other device, the DM's at the same table; invariant 7
  says so. The copy holds what the player wrote (names and notes of found things): it is in the
  DM's state file.
- Two phones that open one hero follow each other: the last change wins on both.
