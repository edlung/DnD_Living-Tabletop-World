# Work Order — Offline Stage 1530: reading ahead is not playing

Authority: the owner's «Делай 5, 6, 7, 14» of 2026-12-02
(`reviews/OWNER_TABLE_SECOND_PASS_2026-12-02.json`), finding 7 of the second readiness pass. Branch
`claude/offline-1530-reading-ahead` on `claude/offline-1520-book-shows-what-it-knows`. ADR 0093
(amends ADR 0082 and 0086).

## Deliver

1. An evening begins with «Начать вечер» (in the pace line's place on an evening's opening and on a
   scene) or with the table's first act — a picture on the TV, a roll on the table, a fight; the
   scene open then is the evening's first line.
2. With no evening on, a story spread opened and a note written are not logged; the pace does not
   count; the table's sound tried begins no evening.
3. «Закончить вечер» on the evening's ending spread and in the log's slip; after it the book is
   read again, and the evening is «в прошлый раз» at once.
4. A try taken back: «Вечер начат» with «Это проба», and «Это была не игра — стереть вечер» by two
   presses on any evening of the log.
5. Unit tests of the rule; the journeys of the log, the path and the room follow it.

## Boundaries

Nothing leaves the device; the state file's format does not change. Older logs are read as before.
No merge, no deployment; no relay change.
