# Offline Stage 1250 — the fight at the table: completion report

Work order `work-orders/OFFLINE_1250.md`. Branch `claude/offline-1250-fight`, stacked on
`claude/offline-1240-dice`.

## Кратко по-русски

Бой за столом готов для всех книг: «Начать бой» бросает инициативу всем, фигуры встают на карту и
сразу появляются на телевизоре — без чисел хитов, раненый противник просто отмечен. Мастер ведёт
ходы и хиты противников (−1, +1, −5, −10), павшие пропускаются, раунды считаются, бой переживает
перезагрузку. Для шести боёв без нарисованной карты поле рисуется клетками с трудной местностью и
укрытиями. Я запустил все 175 боёв всех 53 книг: ни одной ошибки.

## Checks

| Check                                                    | Result                                                                                                         |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `src/dm/fight-state.test.ts`                             | 5 pass: start, initiative ties, turns past the fallen, hit-point bounds, figures on the grid                   |
| Every fight of every book in the built app               | 175 fights in 53 books: figures on the book = order = figures on the TV, no hit point on the TV, no page error |
| `tests/table/fight.spec.ts` (Chromium, iPad WebKit)      | Pass: start, TV figures, a foe hurt, next turn, reload, end                                                    |
| `pnpm run test:table`                                    | 19 pass, 1 skipped by design                                                                                   |
| Format, typecheck, lint of the changed parts, unit tests | Pass                                                                                                           |

**Adversarial pass.** The TV never receives the DM's numbers: its fight view draws figures and
the turn; a hurt foe is a class, not a value (the walk checks the TV's text for "n / m" in every
fight). The battlefield's own markup comes from the pack and is placed by numbers, not text.

**Not done.** Conditions, concentration, foes added mid-fight; heroes' hit points stay on the
players' phones (plan §5.4).
