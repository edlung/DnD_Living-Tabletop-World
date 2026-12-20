# Offline Stage 1690 — the spellcasters' comforts: completion report

Authority: `reviews/OWNER_TABLE_MORE_STAGES_2026-12-03.json` (item 6), work order
`work-orders/OFFLINE_1690.md`, ADR 0108. Branch `claude/offline-1690-casters` on
`claude/offline-1680-class-at-table`.

## What changed

- **A higher slot's roll** (`player/upcast.ts`, on the spell's card): «Ячейкой 2-го: 4к8+7» and
  so on for each circle the hero has slots of, for the spells whose higher slot adds dice of
  their own kind; a Life cleric's healing counts its bonus of the slot's circle. A Warlock's
  slots, all of one circle, give one such press.
- **The Font of Magic by presses** (`player/font-of-magic.ts`, under the feature): «1 кр. → +1»
  spends a slot for points, «−2 → 1 кр.» spends points for a slot by the class's table from the
  level it allows; greyed where it cannot be done now.

## Checks

- Format, lint, types, unit tests on the branch; the full validation on the stack's top.
- New unit tests `player/upcast.test.ts` (2) and `player/font-of-magic.test.ts` (2): which
  spells' higher slots add dice; the rolls at the cleric's higher circles and a Warlock's one;
  a slot to points and points to a slot, each refused when the points, the slots or the level
  lack.
- New journeys `tests/table/casters.spec.ts` (2, both browsers): Ася's «Лечение ран» at a 2nd
  circle slot rolls 4к8; Тэс made a Sorcerer spends points, turns a slot into one and back.
- The card looked at in a browser at 766, 390, 320 and 1440 px: no finding in the new parts. At
  390 px the Font's rows first crowded their words beside the presses; each row's words now
  stand on a line of their own.

## Not checked

- The class at a real table.

## Limits

- **The Druid's beast forms are not done**: no source of the SRD 5.2.1 beasts could be read here
  (the PDF came, but this machine has no tool to read its text) and a stat block from memory
  could be wrong. The Wild Shape's feature says what a form may be; the DM's rules say the rest.
- Not merged, not deployed.
