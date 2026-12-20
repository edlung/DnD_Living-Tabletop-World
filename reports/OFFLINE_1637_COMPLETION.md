# Offline Stage 1637 — the Druid: completion report

Authority: `reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`, work order
`work-orders/OFFLINE_1637.md`, ADR 0105 (§12, §13). Branch `claude/offline-1637-druid` on
`claude/offline-1636-bard`. The sixth of the eight classes.

## What changed

- **The class on the card** (`apps/table/src/player/classes/druid.ts`): the Druid's features for
  levels 1 to 20 and the Circle of the Land's — Druidic; the Wild Shape with its uses (one back
  after a Short Rest), the beast it may be, the hours and the temporary hit points by the table;
  Wild Companion; Wild Resurgence; the Elemental Fury; the Archdruid; the Circle's spells,
  Land's Aid, which spends a shape and rolls its dice, Natural Recovery, Nature's Ward and
  Nature's Sanctuary. Of the Elemental Fury's two the card takes Potent Spellcasting, of the
  Circle's four lands the temperate one; the Primal Order is left out.
- **Potent Spellcasting in a cantrip's roll** (`player/spells.ts`): from the seventh level a
  Druid's Wisdom stands beside a cantrip's damage.
- **Six spells the card lacked** (`player/spells-more.ts`): «Звёздный огонёк», «Терновый кнут»,
  «Электрошок», «Разговор с животными», «Лунный луч», «Призыв молнии», and the Druid's set by
  level with the temperate land's.
- **Three builds** — keeper with a shield, shepherd, stormcaller (armour class 15, 13, 14).
- **A Cleric of a book becomes a Druid** in six books: the spare Clerics the Paladin left, and
  only where the book's heroes cast spells (`CLASS.magicOnly`, `scripts/hero-builds/cli.ts`).
- **The count of a fight** knows the class, and counts a Druid as half a healer
  (`scripts/table-packs/fight-balance.ts`).

## Checks

- `pnpm run validate` on the branch: format, lint, types, context budget (413 files, none over
  target), 519 unit tests, the build, the floor, 199 journeys passed and 9 skipped (Chromium and
  iPad WebKit).
- New unit tests `player/classes/druid.test.ts` (4): the features at each level; the shape's
  uses, rest, beast, hours and temporary hit points, and the dice of Land's Aid at the third,
  tenth and fourteenth levels; the class's spells with the land's at the third and fifth levels;
  Wisdom in a cantrip's roll from the seventh level and not in a circle's spell. In
  `hero-builds.test.ts`: the builds' armour class and a Cleric made a Druid.
- The library's test (all 53 books): builds of the heroes' own classes, every weapon pictured,
  every fight inside its band with the Druids counted.
- A Druid's card looked at in a browser (bellwether-hollow, Беря Тихопев) at 766, 390, 320 and
  1440 px. The layout audit names one thing at 1440 px — a feature that ends in its roll button
  beside features that end in text — which is how every feature with a roll has looked since
  Stage 1350; nothing else.

## Not checked

- **No journey opens a Druid's card**: the journeys build two books, and neither has a spare
  Cleric left.
- The choices against the heroes' portraits; the class at a real table.

## Limits

- Six books only: a book gives a class one spare hero, the Clerics' went to the Paladin first,
  and a book without magic takes no Druid.
- A beast's own numbers are not on the card: the DM's book or the rules give the form.
- Not merged, not deployed.
