# Work Order — Offline Stage 1570: the DM hands a player a thing and asks a phone for a roll

Authority: the owner's «Да» to queue 1 (`reviews/OWNER_TABLE_AT_THE_TABLE_2026-12-02.json`),
finding 10 of the second readiness pass. Branch `claude/offline-1570-hand-to-a-player` on
`claude/offline-1560-shorter-card`. ADR 0096 (on ADR 0095's route; no relay change).

## Deliver

1. «Передать» on a hero's page: a slip with a found thing, coins, a note for that player and one
   of the book's handouts; what is filled goes as one gift to that hero's phone.
2. The card takes it once: the thing into «Найдено», the coins into the purse, the note and the
   handout into «От мастера»; a notice in the card's head says what came.
3. «Попросить бросок на телефоне» on a scene's check: which way (when several) and whom (all or
   one hero); the phone shows the ask with «Бросить», which throws the card's own roll. The
   difficulty never leaves the book.
4. The slip says how many phones heard; a gift is a line of the evening's log.
5. Unit tests of the readers and a journey with a book and a phone.

## Boundaries

No rule's number travels: no hit points, level or condition by this way. No merge, no deployment.
