# Offline Stage 1635 — the Ranger: completion report

Authority: `reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`, work order
`work-orders/OFFLINE_1635.md`, ADR 0105 (§10). Branch `claude/offline-1635-ranger` on
`claude/offline-1634-paladin`. The fourth of the eight classes.

## What changed

- **The class on the card** (`apps/table/src/player/classes/ranger.ts`): the Ranger's features
  for levels 1 to 20 and the Hunter's — the Favored Enemy with «Метка охотника» cast without a
  slot twice a day at first and more by the table, its die, and what the thirteenth, seventeenth
  and twentieth levels add; Tireless and Nature's Veil by the hero's Wisdom; the Hunter's Lore,
  the Colossus Slayer's die, the first of the Hunter's defensive choices. A second attack at the
  fifth level, ten feet of speed at the sixth (`levels.ts`).
- **Three spells the card lacked** (`player/spells-more.ts`): «Метка охотника», «Опутывание»,
  «Бесследное передвижение», and the Ranger's set by level.
- **Three builds** — archer, skirmisher, warden with a shield (armour class 15, 15, 17) — each
  with an expertise and two spells.
- **A Rogue of a book becomes a Ranger** in 16 books. Each class now draws its own lot
  (`scripts/hero-builds/cli.ts`): with one lot for all, the Ranger was passed over in exactly the
  books the Monk had been.

## Checks

- `pnpm run validate` on the branch: format, lint, types, context budget (409 files, none over
  target), 509 unit tests, the build, the floor, 199 journeys passed and 9 skipped (Chromium and
  iPad WebKit).
- New unit tests `player/classes/ranger.test.ts` (4): the features at each level; the mark's
  uses and die by the table and its plain name; the class's spells at the third, fifth and ninth
  levels with their dice; the fifth and sixth levels. In `hero-builds.test.ts` the builds'
  armour class.
- The library's test (all 53 books): builds of the heroes' own classes, every weapon pictured,
  every fight inside its band with the Rangers counted.

## Not checked

- **No journey opens a Ranger's card**: the journeys build two books, and neither has a spare
  Rogue left. The class's card is covered by its unit tests and by the same code paths the
  Paladin's journey walks.
- The choices against the heroes' portraits; the class at a real table.

## Limits

- Of the Hunter's choices the card takes the first of each (Colossus Slayer, Escape the Horde).
- Not merged, not deployed.
