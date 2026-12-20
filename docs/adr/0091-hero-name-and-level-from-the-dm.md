# 0091. A hero's name and the table's level are the DM's, and reach the phones

- Status: **Accepted** 2026-12-02 by the owner's «продолжаем работать над списком "Что мешает
  игре"» (`reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`); every detail below is the session's
  (S) and stays the owner's to overrule.
- Amends: ADR 0077 and 0084 (the relay passes one more message from the book to the cards), the
  offline plan §5 and Stage 1310 (the hero's level on the card), `ARCHITECTURE_INVARIANTS.md` 6.
- Context: a book's heroes come with names, and a player could not give a hero their own. The
  table's level was set by the DM in the book but reached a phone only by a new scan of the QR
  code, while any player could raise their own hero to the 20th level on the card.

## Decision

1. **The DM names a hero in the book** — «Имя» on the hero's page opens a slip; «Вернуть имя из
   книги» takes the name off. The name is kept on the DM's device with the book's state
   (`heroname:<book>:<hero>`) and the book opens again with it everywhere: the page, the fight, the
   TV, paper. The book is the table's one place of truth for names, so a roll that says whose it is
   always finds its figure; the fight finds a hero by its key, not by the name.
2. **One message tells the cards** the table's level and the heroes' names (`POST …/table`, to the
   cards' side): when the book opens — it opens again after the level, the party or a name changes
   — and a moment after a card says it is there. The relay checks the shape, a level of 1–20 and
   names of at most 60 characters; the card takes its own book, its own hero and a level not below
   the hero's written one.
3. **A card that hears the book follows it**: the level and the name change at once and the card
   says once what changed. From then on the card shows the level as the DM's, without «−» and «+».
   A card that never heard a book keeps them: a table with no link sets the level by hand.
4. **The QR code carries both** for a phone with no link: `#hero-<code>.<level>.<name>`, the name
   as base64url after the level. The phone keeps the name under the same key as the book.

## Consequences

- Deploying needs the relay's new route with the client.
- Making a new hero — another class, other abilities — is still not in the client: a table plays
  the book's heroes under the names it gives them.
