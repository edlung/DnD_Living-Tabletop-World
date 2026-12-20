# Work Order — Offline Stage 1650: a book's plan of levels

Authority: the owner's answers on queue 3 (`reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`): the
heroes begin at the third level and rise by milestones; levels and fights before the new classes.
Branch `claude/offline-1650-levels` on `claude/offline-1631-builds`. ADR 0103.

## Deliver

1. A level for every evening of every book in its pack: the book's own plan, or one made by the
   builder — two rises in a book of up to nine evenings, three in a longer one.
2. An evening's ending before a rise says so, with the press that raises the table.
3. Unit tests, the library's test, a journey, the full validation.

## Boundaries

No book's text changes. No fight changes (Stage 1640). No merge, no deployment.
