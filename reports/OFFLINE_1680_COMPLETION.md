# Offline Stage 1680 — a class chosen at the table: completion report

Authority: `reviews/OWNER_TABLE_MORE_STAGES_2026-12-03.json` (item 4), work order
`work-orders/OFFLINE_1680.md`, ADR 0107. Branch `claude/offline-1680-class-at-table` on
`claude/offline-1670-device-check`.

## What changed

- **The builds moved into the client** (`apps/table/src/builds/`: `table.ts`, `classes.ts`,
  `builds.ts` and its test), and the pack's builder and `scripts/hero-builds/cli.ts` import them.
- **«Класс» on a hero's page** in the DM's book (`dm/hero-class-ui.ts`): a slip of the twelve
  classes as tiles, the hero's present one pressed and the book's own marked «из книги». A press
  gives the hero the class (`hero-class.ts`): the build of it the description calls for most, laid
  over the pack's sheet; the book's own takes the choice off. The book opens again with it.
- **Everywhere the DM's device shows the hero**: applied in `atTable` before the level (the page,
  «Кто играет», the fight, the printed sheet), and on the same device's player screen.
- **In the hero's QR code**: the build after the group (`.bard-minstrel`, `_n` in a book without
  magic); a phone opening the code has the class's card.

## Checks

- Format, lint, types, unit tests on the branch; the full validation on the stack's top.
- New unit tests `hero-class.test.ts` (4): a Fighter made a Bard (class, saves, armour, slots,
  spells, weapons, the armour among the things and a cloak's added words gone); no spells in a
  book without magic and nothing for the own class; a Monk's speed; the link's words. The moved
  `builds/builds.test.ts` passes where it now lives.
- New journeys `tests/table/class-at-table.spec.ts` (2, both browsers): Finn made a Bard on his
  page, his code opened on a phone with a Bard's features and spells, and the Fighter back; Тэс
  made a Warlock opens so on the DM's own player screen. `hero-name`, `builds`, `party` pass.
- The slip looked at in a browser at 766, 390, 320 and 1440 px: no finding in it. The audit's
  findings under it are the book's bookmarks, as on main.

## Not checked

- A phone opening a hero's code on a real device; the class at a real table.

## Limits

- The fights stay counted for the book's heroes; a weapon or spell no hero has is unpictured.
- A phone already open hears of the class only when its code is shown again.
- Not merged, not deployed.
