# Work Order — Offline Stage 1450: the age on the shelf

Authority: the owner's «продолжаем работать над списком "Что мешает игре"» of 2026-12-02
(`reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`), weak place 6 of the readiness check. Branch
`claude/offline-1450-age-on-shelf` from main `323a3173`. No ADR: nothing of the architecture moves.

## Deliver

1. The pack carries the age the campaign is written for (`audience` of the library's card, «12+»);
   the shelf entry carries it too.
2. The shelf shows it on each cover, and narrows by the youngest player's age: «Игрокам от 8 / 12 /
   14 / 16 лет» keeps the books written for that age and younger; a book that does not say is not
   offered. The chips appear only where they narrow something.
3. The DM's title page says the age among the book's facts.
4. A book that calls itself a family or a cosy one is in the light family whatever else it is (a
   family investigation was filed under noir); the family is named «Лёгкие и добрые», since it also
   holds books for 14+ and 16+.
5. Unit tests (the age's reading, the family rule, every library book says its age) and a journey.

## Boundaries

No merge, no deployment. Deploying needs the library built again (the packs change); no relay
change.
