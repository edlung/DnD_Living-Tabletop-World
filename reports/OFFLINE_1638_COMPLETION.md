# Offline Stage 1638 — the Sorcerer: completion report

Authority: `reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`, work order
`work-orders/OFFLINE_1638.md`, ADR 0105 (§14). Branch `claude/offline-1638-sorcerer` on
`claude/offline-1637-druid`. The seventh of the eight classes.

## What changed

- **The class on the card** (`apps/table/src/player/classes/sorcerer.ts`): the Sorcerer's
  features for levels 1 to 20 and the Draconic Sorcery's — the Innate Sorcery, twice a day, with
  what the seventh and the twentieth levels add; the Font of Magic, as many Sorcery Points as
  levels, marked on the card, with what a slot costs and the Sorcerous Restoration; the
  Metamagic; the Draconic Resilience and spells, Elemental Affinity, Dragon Wings and Dragon
  Companion. Of the ten Metamagic options the card takes six: Quickened and Empowered, then
  Heightened and Careful, then Subtle and Twinned.
- **The Draconic Resilience in the sheet**: a hit point a level from the third level
  (`draconicHp` in `apps/table/src/levels.ts` — for the build, for a level gained and for the
  count of a fight), and Charisma beside Dexterity in the armour class (the build's
  `unarmored`).
- **Five spells the card lacked** (`player/spells-more.ts`): «Цветной шарик», «Приказ», «Смена
  обличья», «Дыхание дракона», «Страх», and the Sorcerer's set by level with the dragon's.
- **Three builds** — flame, storm, charmer (armour class 15, 15, 14), without armour.
- **A Wizard of a book becomes a Sorcerer** in 13 books, all with magic: where the description
  calls for it and in a third of the others; 16 books keep their spare Wizard for the Warlock.
- **The count of a fight** knows the class: it casts what a Wizard casts, with Charisma.
- A plural mended in the Druid's Wild Shape («3 временных хита»), with the helper the Sorcerer's
  points use.

## Checks

- `pnpm run validate` on the branch: format, lint, types, context budget (415 files, none
  over target), 524 unit tests, the build, the floor, 199 journeys passed and 9
  skipped (Chromium and iPad WebKit).
- New unit tests `player/classes/sorcerer.test.ts` (4): the features at each level; the points,
  their plural, the costs of a slot by level, the Metamagic of the second, tenth and seventeenth
  levels; the hit points a level gives from the third level and below it; the class's spells
  with the dragon's at the third and fifth levels. In `hero-builds.test.ts`: the builds' armour
  class, and a Wizard made a Sorcerer with the dragon's hit points.
- The library's test (all 53 books): builds of the heroes' own classes, every weapon pictured,
  every fight inside its band with the Sorcerers counted.
- A Sorcerer's card looked at in a browser (glass-republic, Ора Милл) at 766, 390, 320 and
  1440 px: the layout audit finds no error.

## Not checked

- **No journey opens a Sorcerer's card**: the journeys build two books, and neither has a spare
  Wizard.
- The choices against the heroes' portraits; the class at a real table.

## Limits

- The Sorcery Points are marks to press; the card does not turn a slot into points or back.
- Elemental Affinity's bonus is in the feature's words, not in a spell's roll: the card does not
  know a spell's kind of damage.
- Not merged, not deployed.
