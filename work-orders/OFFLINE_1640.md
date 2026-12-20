# Work Order — Offline Stage 1640: the fights

Authority: the owner's answers on queue 3 (`reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`): fights
medium, the final one hard; levels and fights before the new classes. Branch
`claude/offline-1640-fights` on `claude/offline-1650-levels`, with `claude/offline-1630-seats`
merged in. ADR 0104.

## Deliver

1. Every fight of every party size counted for its heroes and the level of its evening: an
   ordinary fight about a third of the party's hit points over three or four rounds, the book's
   last more than half over five.
2. The foes keep their number, names, pictures and kinds of attack.
3. A move for each fight's leader; two for the leader of the book's last fight.
4. The fight's page says what was counted; the moves stand beside the attacks.
5. Unit tests, the library's test, a journey, the full validation.

## Boundaries

No edition's file changes: the count is the builder's. No new mechanics in the fight's sheet: a
move is words for the DM. No merge, no deployment.
