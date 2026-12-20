# Work Order — Offline Stage 1380: the evening's log, «в прошлый раз», the pace

Authority: the owner's choice of 2026-12-01 (`reviews/OWNER_TABLE_NEXT_STAGES_2026-12-01.json`),
ADR 0082. Branch `claude/offline-1380-journal-pace`, stacked on Stage 1370.

## Deliver

1. The log written by the book: the story's spreads opened, what goes on the TV (not the cover or a
   dark screen), the rolls thrown on the table (the DM's and the players'), fights begun and ended
   (rounds, the fallen), notes written. Never the DM's secret rolls. At most 800 lines, on the
   device and in the state file. Evenings are cut at a pause of six hours.
2. «Журнал» among the bookmarks: a slip with «в прошлый раз» on top (where the table stopped, the
   scenes, fights, notes, how much went on the TV and was rolled; «Открыть, где остановились») and
   every evening, newest first, line by line.
3. A book opened on a new evening says so in a toast with «В прошлый раз».
4. The pace on a scene's left page: how long the evening goes, the plan's whole, the scene's planned
   stretch and «в графике» / «отстаёте на …» / «опережаете на …» (five minutes either way are on
   time). An evening that goes on from the middle of a chapter is counted as on time there; «С
   этой минуты» begins the count again. Nothing for a book without minutes.
5. Unit tests (evenings, summary, last time, chapter start, pace) and journeys; looked at 1440 px.

## Boundaries

No merge, no deployment. The log never goes to the TV or a phone; it holds no book text beyond
titles and what the DM wrote.
