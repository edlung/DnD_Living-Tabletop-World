# Offline Stage 1240 — the dice: completion report

Work order `work-orders/OFFLINE_1240.md`. Branch `claude/offline-1240-dice`, stacked on
`claude/offline-1230-tv`.

## Кратко по-русски

Кубики честные, и теперь это проверено тестами. Значение даёт криптографический генератор
устройства без перекоса, а 3D-бросок потом ложится ровно на него: анимация число не решает.
Каждая грань каждого кубика выпадает одинаково часто (проверка хи-квадрат), преимущество и помеха
берут нужный кубик, процентный кубик правильно раскладывается на десятки и единицы. Бросок «на стол»
доходит до телевизора с крупным итогом и сам гаснет, «себе» остаётся в книге. При «уменьшении
движения» итог показывается сразу. Лоток и формулы в книге больше не дают набрать 999 кубиков.

## Checks

| Check                                                    | Result                                                                                                                                              |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/table/src/roll.test.ts`                            | 21 pass: rejection sampling, evenness of d4–d100, advantage and disadvantage, limits, landing on every value for every kind, the d100 and the d10   |
| `tests/table/dice.spec.ts` (Chromium, iPad WebKit)       | 6 pass: a public roll on the TV (total 2–12 for 2к6, ≥ 72 px on a 720 px TV, gone by itself), the DM's own roll and Esc, reduced motion under 2.5 s |
| Format, typecheck, lint of the changed parts, unit tests | Pass                                                                                                                                                |

**Adversarial pass.** The evenness test uses the real cryptographic source, so it can fail by
chance; its threshold makes that about one run in 100,000 per die. A formula from a pack ("999к6",
"к20 + 5000") cannot freeze the throw or print an absurd total now. A die the shell or a pack names
outside d4–d100 falls back to a d20.

**Not verified.** Sound heard on a real TV.
