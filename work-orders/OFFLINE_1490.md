# Work Order — Offline Stage 1490: the hero's name and the level from the DM

Authority: `reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`, weak place 8 of the readiness check;
ADR 0091. Branch `claude/offline-1490-hero-name-level`, stacked on Stage 1480.

## Deliver

1. The DM's book: «Имя» on a hero's page — a slip to type the name the player chose, kept with the
   book's state, used on the page, in the fight, on the TV and on paper; the book's own name back
   with one press.
2. The relay: `POST …/table` from the book to the cards — the table's level and the heroes' names.
3. The card: it follows the level and the name it hears, says once what changed, and shows the
   level as the DM's (no «−» and «+») once it has heard the book.
4. The QR code carries the name after the level.
5. The fight finds a hero by its key; a saved fight takes the heroes' names as they are now.
6. Unit tests (the name's link, the message's reading, the relay's route) and a journey.

## Boundaries

No merge, no deployment (the relay's `hub.ts` and `server.ts` go with the client). No making of a
new hero, no other classes.
