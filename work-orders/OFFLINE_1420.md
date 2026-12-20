# Work Order — Offline Stage 1420: the path through the evenings

Authority: the owner's «выполняй 1-3» of 2026-12-02 (`reviews/OWNER_TABLE_THREE_MORE_2026-12-02.json`),
ADR 0086 (after ADR 0074 §1.5). Branch `claude/offline-1420-evening-path`, stacked on Stage 1410.

## Deliver

1. The contents page of the DM's book shows the path: every evening with its hint — where the
   ribbon lies (or the evening opened last), played, next by the book, later — how many of its
   clues the table found and the days the log saw it; above the list how many are played and which
   is next, and that the order is a hint, never a lock.
2. The DM's marks, kept on the device with the book (the state file carries them): «сыгран» beside
   each evening and at the evening's end beside the ribbon; «Стол нашёл» on each clue, shown on the
   evening's and the scene's clue chips. The log writes both.
3. Unit tests of the path and a journey from the contents page through the marks and a reload.

## Boundaries

A clue's data says where it lies, not where it leads: no guess which evening a clue opens. No map
drawn in the book. No merge, no deployment.
