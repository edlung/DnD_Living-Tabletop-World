# Offline Stage 1633 — the Monk: completion report

Authority: `reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`, work order
`work-orders/OFFLINE_1633.md`, ADR 0105 (§6–7). Branch `claude/offline-1633-monk` on
`claude/offline-1632-barbarian`. The second of the eight classes.

## What changed

- **The class on the card** (`apps/table/src/player/classes/monk.ts`): the Monk's features for
  levels 1 to 20 and the Warrior of the Open Hand's — focus points, one a level, back after any
  rest; Uncanny Metabolism and Wholeness of Body that heal by a roll; Deflect Attacks with the
  hero's numbers; Stunning Strike with its save.
- **The bare hand among the attacks** (`words.ts` `unarmed`, `sheet.ts` `weaponRoll`): a Monk's
  weapons strike on Dexterity, with the class's die where it is larger than the weapon's own — к6,
  к8 from the fifth level, к10, к12.
- **Three builds** — open hand, wanderer, sage — with Unarmored Defense by Wisdom (16, 15, 16),
  no shield, ten feet of speed; more speed by the table and a second attack at the fifth level
  (`levels.ts`).
- **A Rogue of a book becomes a Monk** in 20 books: where the description calls for it, and in a
  share of the others, leaving Rogues for the Bard and the Ranger (`--share`). In a book without
  arms a Monk carries the bare hand and a staff.
- The builds' table is split from what is done with a build
  (`hero-build-table.ts`, `hero-build-classes.ts`, `hero-builds.ts`): the file had passed the
  size target.

## Checks

- `pnpm run validate` on the branch before the split: 499 unit tests, the floor, 197 journeys
  passed and 9 skipped (Chromium and iPad WebKit); the context budget warned of the one file.
  After the split: format, lint, types, the context budget clean (403 files), the 499 unit tests,
  the packs and the client rebuilt, the floor, and the hero journeys (20) again. The other
  journeys were not run again after the split, which moved code between files of the builder.
- New unit tests `player/classes/monk.test.ts` (5): the features at each level, the focus and
  the die by the table, the rolls with the hero's numbers, the bare hand and a Monk's weapons —
  and a longsword and a Rogue's dagger left alone — the fifth level and the speed. In
  `hero-builds.test.ts`: the builds' armour class and a Rogue made a Monk.
- The library's test (all 53 books): builds of the heroes' own classes, every weapon pictured,
  every fight inside its band with the Monks counted.
- Journey `tests/table/monk.spec.ts` (Chromium and iPad WebKit): a Monk's card — the class line,
  armour class 16, the bare hand at +5 for 1к6+3, the staff on Dexterity, three focus points,
  the subclass's mark.

## Not checked

- The choices against the heroes' portraits; the class at a real table.

## Limits

- The journeys' second book was given its Monk by name (`--book`), not by the lot: a book the
  journeys can open needed one.
- The 40 Barbarians were taken before the classes shared a class's heroes; the Paladin's and the
  Ranger's stages will take some of them.
- Not merged, not deployed.
