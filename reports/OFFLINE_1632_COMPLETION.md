# Offline Stage 1632 — the Barbarian: completion report

Authority: `reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`, work order
`work-orders/OFFLINE_1632.md`, ADR 0105. Branch `claude/offline-1632-barbarian` on
`claude/offline-1640-fights`. The first of the eight classes.

## What changed

- **The class on the card** (`apps/table/src/player/classes/barbarian.ts`): the Barbarian's
  features for levels 1 to 20 and the Path of the Berserker's, with the hero's numbers — the
  rages by the table (three at the third level, one back on a short rest), what a rage adds, the
  dice of the frenzy and the brutal strike, the save of the presence. A second attack and ten feet
  of speed come at the fifth level (`levels.ts`).
- **Three builds** — berserker, bulwark with a shield, wanderer with a spear — with Unarmored
  Defense in the armour class (15, 16, 14), a d12 for hit points (35 at the third level).
- **A build changes a hero's class** (`hero-builds.ts` `sheetWith`): the class, the saving throws,
  the hit points, and no spells where the class has none.
- **One Fighter of a book becomes a Barbarian** where the book has two (`convert`): 40 books. Not
  a hero of the book's smallest party, so a table of three or four is still offered the four
  trades and picks the Barbarian in «Кто играет».
- **A book without arms names the features in its own tone** (`sheet.plain`): «Напор» for the
  rage, «Разгон» for the frenzy, «Безоглядный удар», «Сильный удар».
- **The count of a fight** knows the class: a rage's damage, the second attack.
- A spear among the weapons, pictured from the kit.

## Checks

- `pnpm run validate` on the branch: format, lint, types, context budget (398 files, none over
  target), 493 unit tests, the build, the floor, 195 journeys passed and 9 skipped (Chromium and
  iPad WebKit).
- New unit tests: `player/classes/barbarian.test.ts` (5: the features at each level, the uses and
  the damage by the table, the rolls, the plain names with no word of rage left, the fifth
  level); in `hero-builds.test.ts` the builds' armour class, a class changed by a build, and who
  takes the class (4).
- The library's test (all 53 books): every hero's build is of the hero's class, every fight
  still inside its band with the Barbarians counted.
- Journey `tests/table/barbarian.spec.ts` (2 × 2 browsers): a Barbarian's card in a book without
  arms — the class line, armour class 15, 35 hit points, «Напор» three of three, «Разгон» with its
  roll, no spells; the DM's «Кто играет» has one Fighter and one Barbarian, the Barbarian not yet
  at the table.
- Layout: the card's features at 390, 766 and 320 px, by the audit script and by eye.

## Not checked

- The 40 choices against the heroes' portraits: a Barbarian has no armour, and a picture drawn
  for a Fighter may show some.
- The class at a real table.

## Limits

- Thirteen books have no Barbarian: three have four heroes, the others one Fighter or all of them
  in the smallest party.
- The class's Weapon Mastery and its extra skill at the third level are left out, as the first
  four classes' choices are.
- Not merged, not deployed.
