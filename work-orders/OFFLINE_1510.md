# Work Order — Offline Stage 1510: a fight stands on its own scene

Authority: the owner's «Делай 5, 6, 7, 14» of 2026-12-02
(`reviews/OWNER_TABLE_SECOND_PASS_2026-12-02.json`), finding 6 of the second readiness pass. Branch
`claude/offline-1510-fight-on-its-scene` from main `e3b470ae`. No ADR: nothing of the architecture
moves.

## Deliver

1. The pack builder puts each fight of an evening on the scene the book's own words name: the
   scene the fight's trigger says («Вечер 8, сцена 2»), a scene titled as the fight, a scene that
   names it (in quotes first, then bare, then in another case); only then, as before, the first
   scene at the fight's place, a scene that speaks of a fight, the last scene.
2. Unit tests of the rule; the library's test checks that every fight of every evening stands on
   one of its scenes, and that the starter book's first fight stands at the gate.
3. The report says how many of the library's fights moved and by which rule.

## Boundaries

The client does not change. No merge, no deployment. Deploying needs the library built again (the
packs change; a kept book of an older version is dropped and kept anew when opened with a network).
