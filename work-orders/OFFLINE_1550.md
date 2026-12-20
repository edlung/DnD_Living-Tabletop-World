# Work Order — Offline Stage 1550: a card says whose turn it is

Authority: the owner's «Да» to queue 1 (`reviews/OWNER_TABLE_AT_THE_TABLE_2026-12-02.json`),
finding 8 of the second readiness pass. Branch `claude/offline-1550-your-turn` from main
`71a37160`. ADR 0095.

## Deliver

1. The relay's route `tell` for the book's small words to the cards: the envelope checked, the
   body passed as it is under the ordinary limit, heard on the cards' side only.
2. The fight's turn from the book: the round, the acting figure's name, the hero whose turn it is
   and the hero right after; nothing the TV does not show. Sent on a change, again every 20
   seconds, and «no fight» at its end.
3. The card's line under its header: «Ваш ход!» with a hum, «Вы следующий», «Ходит …», the round;
   gone when the fight ends or the table is not heard for 75 seconds.
4. Unit tests (the relay's route, the turn's making and reading) and a journey with a book and a
   phone.

## Boundaries

No hit points and no number of the fight leave the book. No merge, no deployment; a deploy needs
the relay's `hub.ts` and `server.ts`.
