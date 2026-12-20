# 0087. Printing to paper

- Status: **Accepted** 2026-12-02 by the owner's «выполняй 1-3» (`reviews/OWNER_TABLE_THREE_MORE_2026-12-02.json`);
  every detail below is the session's (S) and stays the owner's to overrule.
- Follows: `docs/OFFLINE_TABLE_PLAN.md` §2.4 («print to paper», later).

## Decision

1. **A print page of the book, not a print of the book.** `#print-<book>` lays out A4 sheets made for
   paper: the heroes' sheets, the DM's memo, the handouts. The browser prints them (or saves a
   PDF); the app makes no file. The DM's book itself stays a screen.
2. **A hero a page**, at the table's party and level (`atTable`), with the card's own numbers and
   features (subclass included) and boxes for what a pencil keeps: hit points, temporary hit
   points, uses, slots, Hit Point Dice, death saves, inspiration, coins. The QR code opens the card
   on a phone, so paper and phone can be used together.
3. **The memo is the DM's**: difficulties, secrets of checks and the foes' numbers are on it and
   say so; the handouts are the players' and carry only their own text.
4. **Ink, not plates**: black on white, the book's dark marks (difficulty, dice) as bold text; the
   choice bar is the screen's only. On a small screen the sheets are shown smaller, as a preview.

## Consequences

- A table without phones can play from paper; a lost phone does not stop a hero.
- The memo runs to several pages for a long campaign (four for «Маяк Между Ветрами»).
