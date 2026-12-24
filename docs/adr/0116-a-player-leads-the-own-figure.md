# 0116. A player leads the own figure: the board on the phone, and one new word to the book

- Status: **Proposed** 2026-12-23. The owner took the prototype in which a player does this («Да,
  берём») and asked to go on with it (`reviews/OWNER_GRIMOIRE_2026-12-23.json`); every detail below is
  the session's and stays the owner's to overrule.
- Amends: ADR 0077 (the relay), ADR 0095 (the book's word to the cards), ADR 0078 (the fight).
- Context: at a real table a player moves the own miniature. Until now only the DM moved figures, on
  the book's board; a phone knew whose turn it was, not where anyone stood.

## Decision

1. **The board goes to the phones** as one more of the book's small words (`kind: 'field'`, ADR 0095):
   the fight's name, the size of the board, who stands where by name and side, who is down, and, in a
   hero's turn, the squares that hero can still reach. This is what the TV shows anyway: no hit
   points, armour class, initiative or picture, and nothing of the DM's. Sent after every change and
   again every 20 seconds while the fight goes on.
2. **A move is a word to the book**: `POST …/move`, `{ v: 1, campaign, hero, fight, x, y }`, heard on
   the book's side of the room. The relay checks its shape, writes it anew and stores nothing.
3. **The book decides.** It moves the figure only when the fight goes on, it is that hero's turn, the
   hero is not down and the square is among those the rules allow with what is left of the speed; the
   way is counted as when the DM moves it, and «Шаг назад» takes it back. Otherwise the figure stays
   and the board is told again, so that the phone shows where it stands.
4. **On the phone** a page «Поле» stands before the others while a fight goes on and opens by itself
   when the hero's turn begins. A touched square shows the painted figure over it and the distance; a
   second touch or «Поставить» sends the move. Only the new interface has this page; the present card
   drops the kind it does not know.

## Consequences

- The DM's hand is above the player's: a figure can always be moved in the book, and the book works
  without any phone.
- A deploy of the new interface needs the relay's `hub.ts` and `server.ts` with the client. With an
  older relay the phone says that the book did not hear and asks to show the DM.
