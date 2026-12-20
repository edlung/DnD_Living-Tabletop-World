# Work Order — Offline Stage 1540: saving from the book, copies on the device, a word of an update

Authority: the owner's «Делай 5, 6, 7, 14» of 2026-12-02
(`reviews/OWNER_TABLE_SECOND_PASS_2026-12-02.json`), finding 14 of the second readiness pass.
Branch `claude/offline-1540-saving-and-updates` on `claude/offline-1530-reading-ahead`. ADR 0094.

## Deliver

1. The state saved to a file from the book: a card on an evening's ending spread with whether the
   table changed and when the last file was made; the same offered when an evening is ended.
2. Copies of the state the device takes by itself — before an evening, before a state file is
   loaded, before a copy is brought back — the newest five, listed on the shelf and brought back
   by two presses; the words say plainly that a copy is not a file.
3. The book's open page and ribbon kept by the spread's key beside the number.
4. A page says when a newer version of the table took its place: a notice in the book and a line
   on the shelf, each with «Открыть заново».
5. Unit tests and a journey; the layout audit of the stack's new screens, its findings fixed.

## Boundaries

Nothing leaves the device. The state file's format and the service worker do not change. No merge,
no deployment; no relay change.
