# Offline Stage 1460 — mistakes in a fight are taken back: completion report

Authority: `reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`, work order
`work-orders/OFFLINE_1460.md`, ADR 0089. Branch `claude/offline-1460-fight-mistakes`, stacked on
Stage 1450 (PR 155).

## What changed

- **«Отменить»** (`dm/fight-store.ts` `remember`, `undo`; `dm/fight-mend.ts` `stepBack`,
  `whatWas`): the fight's foot has it beside «Закончить бой»; each commit of the DM's, a pick that
  resolves an attack or a damage, and a figure's move are steps. A step back keeps the phones' hit
  points and death saves; the slip says «Отменено: …».
- **Initiative by hand** (`setInitiative`): the number on a figure's slip is a button; the keypad
  takes the number rolled at the table.
- **A hero back in the fight** (`heroJoins`): «Добавить» lists the heroes not in the fight.
- **An ending taken back**: «Вернуться в бой» on the summary.
- **The shelf asks first** (`shelf.ts`, `packs/state-file.ts` `peekState`): removing a book needs a
  second press; a state file shows its count and date and is written on «Загрузить».
- `dm/fight-keys.ts` holds what a typed number means (moved from `fight.ts`, now 474 lines).

## Checks

- Unit tests: `dm/fight-mend.test.ts`, `packs/state-file.test.ts`.
- Journeys `tests/table/mend.spec.ts` on Chromium and iPad WebKit: undo of a damage, a turn and a
  figure taken out; a typed initiative; a hero joining again and an ending taken back; the shelf's
  two questions. `fight.spec.ts` and `holds.spec.ts` still pass.
- Layout audit of the fight with the new controls at 1180, 1024, 766, 390 and 320: no finding for
  the foot or the slip; on a phone the foot's quiet pair shows its icons only.
- The full validation is run for the stack and reported with its last stage.

## Not verified

- A long evening of undo at a real table; touch on a real tablet.

## Known limits

- No undo after a reload of the book; no undo on the player's card.
