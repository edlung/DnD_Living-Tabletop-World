# Offline Stage 1510 — a fight stands on its own scene: completion report

Authority: `reviews/OWNER_TABLE_SECOND_PASS_2026-12-02.json`, work order
`work-orders/OFFLINE_1510.md`. Branch `claude/offline-1510-fight-on-its-scene` from main `e3b470ae`.

## What was wrong

A campaign ties a fight to an evening, not to a scene. The builder put «Начать бой» on the first
scene set at the fight's place. An evening is often set in one place, so the button stood on the
first scene: in «Маяк Между Ветрами» on the feast, while the fight is the third scene's, at the
gate. Counted over the 53 books before this stage: of 169 fights on scenes, 109 stood on the first
scene, and 92 stood on a scene that does not name the fight while another scene of the evening does.

## What changed

- `scripts/table-packs/fight-scene.ts` (`sceneOfFight`): the scene is read from the book's own
  words, the surest first — the trigger's «Вечер N, сцена M»; a scene titled as the fight; a scene
  naming it in quotes, bare, in another case; then the old rules (place, a scene that speaks of a
  fight, the last scene).
- `scripts/table-packs/book.ts` uses it.

Over the library: 98 of 169 fights moved. By rule: named in quotes 110, the trigger's scene 31,
the fight's place 13 (no scene names the fight), a scene titled as the fight 9, the last scene 4,
another case 2. 36 fights now stand on the first scene.

## Checks

- Unit tests `scripts/table-packs/fight-scene.test.ts` (each rule and their order).
- `scripts/table-packs/books.test.ts`: in all 53 books every fight of every evening stands on one
  of its scenes; the starter book's first fight stands on the third scene.
- The full validation is run once for the stack of Stages 1510–1540 and reported with the last one.

## Not verified

- The 17 fights no scene names stand where they stood (the place, or the last scene); whether that
  is the scene the author meant is not known from the data.
