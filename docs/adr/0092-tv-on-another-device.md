# 0092. A TV on another device follows the book over the relay

- Status: **Accepted** 2026-12-02 by the owner's «продолжаем работать над списком "Что мешает
  игре"» (`reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`); every detail below is the session's
  (S) and stays the owner's to overrule.
- Amends: ADR 0076 §1 and the offline plan §3 (the TV is a second window of the DM's device), ADR
  0077 (the relay gets a third side to each room), `ARCHITECTURE_INVARIANTS.md` 1 and 6.
- Context: the TV was only a second window of the same browser — a cable, AirPlay or a cast from
  the DM's device. A smart TV's own browser, a second laptop or a tablet standing by the TV could
  not be the screen, and the web version on an iPad has no second window to give.

## Decision

1. **Off unless the DM turns it on.** «Телевизор на другом устройстве» in the TV's menu opens a
   slip with the switch; while on, the slip shows the screen's address — this site's TV of the book
   with the table's room — as a QR code and in words, and how many screens hear the book.
2. **A third side of the room.** Screens listen on `GET …/tv`; the book posts on `POST …/screen`
   each state the TV gets and each roll thrown for the table, and the state again every 15 seconds
   so a screen opened later catches up. The relay checks the envelope and the size and stores
   nothing; a screen never counts as a book or a card.
3. **Only what the table sees leaves the device, and less than the second window gets.** A fight
   goes without its log and without a number: a figure's hit points become whole, hurt or down —
   which is all the TV draws — and no armour class. The book's text, difficulties and secrets never
   travel, as before.
4. **The far screen trusts nobody.** It opens the book itself (a book shipped with the site) and
   reads every field of a state anew: a known view, short keys, pictures only under this site's
   `packs/`; a roll's dice are checked and its total counted there again.
5. **It needs the internet on both devices** and exists only in the web version. The second window
   of the DM's device stays the way that needs no network, and stays the default.

## Consequences

- Deploying needs the relay's new routes with the client.
- Whoever holds a hero's QR code holds the room and can open the screen's address: they see what
  the table's TV shows, nothing more.
- A book added from a file is not on the far device: its screen cannot show it.
- The table's sound still plays from the DM's device.
