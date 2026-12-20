# Offline Stage 1310 — the table levels up: completion report

Work order `work-orders/OFFLINE_1310.md`. Branch `claude/offline-1310-levels`, stacked on Stage 1300.

## Кратко по-русски

Когда книга говорит «можно предложить уровень 4», мастер нажимает «+» у «Уровня героев» на первой
странице. Листы героев пересчитываются по таблицам SRD: хиты, ячейки заклинаний, бонус мастерства,
атаки воина. QR-код героя несёт новый уровень, и телефон игрока открывает карточку уже на нём. Игрок
может поднять уровень и сам, на карточке; его текущие хиты растут вместе с максимумом.

## What changed

- `apps/table/src/levels.ts` (+ tests): `atLevel(sheet, level)`; hit dice of the 12 classes, full,
  half and pact casters' slots for levels 1–20, Extra Attack.
- `party.ts`: the table's level (`ltw-table:level:<book>`), applied with the party size in `atTable`;
  `Hero.baseLevel` keeps the code's level.
- DM's book: the level stepper; `heroLink` adds `.<level>`.
- Player's card: `mountPlayer(…, from)`, the «Уровень» control (`ltw-table:herolevel:<book>:<hero>`),
  kept hit points follow a new maximum; «Атак за одно действие» shown when above one.
- `Origins.hero` (Swift, Kotlin) and `apps/native-shim/cases.json` (+6 cases) accept `.<level>`;
  ADR 0070 amended.

## Checks

| Check                                                        | Result                                                                                                                                             |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data: 1,443 hero sheets in all editions                      | All level 3, single class (fighter, rogue, cleric, wizard); every hit-point maximum equals the SRD fixed-average formula, so levelling up is exact |
| `levels.test.ts`                                             | Hit points, slots, attacks, proficiency, the floor and the cap                                                                                     |
| Journey `tests/table/levels.spec.ts` (Chromium, iPad WebKit) | DM to 5 → the hero page says 5, the code ends `.5`; another phone opens Finn at 5 with 49 hit points, steps to 6: 58                               |
| `swift test`, `gradlew testDebugUnitTest`                    | Pass (the shared cases with the suffix)                                                                                                            |
| Format, lint, typecheck, unit tests, all table journeys      | Pass                                                                                                                                               |

**Not covered.** New spells and class features at a new level (the campaigns have none to give);
levels below the campaign's.
