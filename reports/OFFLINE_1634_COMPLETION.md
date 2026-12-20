# Offline Stage 1634 — the Paladin: completion report

Authority: `reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`, work order
`work-orders/OFFLINE_1634.md`, ADR 0105 (§8–9). Branch `claude/offline-1634-paladin` on
`claude/offline-1633-monk`. The third of the eight classes, and the first that casts.

## What changed

- **The class on the card** (`apps/table/src/player/classes/paladin.ts`): the Paladin's features
  for levels 1 to 20 and the Oath of Devotion's — the hands' store of five hit points a level,
  marked in fives; the smite once without a slot; the Channel Divinity twice (thrice from the
  eleventh level) with its uses by the hero's Charisma; the auras; the radiant strikes' die.
- **The class's spells** (`player/spells-more.ts`): «Божественная кара» and «Защита от зла и
  добра» beside the spells the card had, and the Paladin's set by level — the second circle from
  the fifth level, the third from the ninth. The card's own slots for a half-caster were there.
- **Three builds** in chain or scale mail, two with a shield (armour class 18, 16, 17), each with
  two spells.
- **A build makes a hero a spellcaster of another class** (`hero-builds.ts` `sheetWith`): the
  class's slots at the hero's level and its casting ability — and nothing of it in a book whose
  own heroes cast no spell.
- **A Cleric of a book becomes a Paladin** in 31 books (25 with spells, six in books without
  magic), sharing the Clerics' spare heroes with the Druid to come.
- In a book without arms the smite is «Решающий удар» and Abjure Foes «Осадить».

## Checks

- `pnpm run validate` on the branch: format, lint, types, context budget (407 files, none over
  target), 505 unit tests, the build, the floor, 199 journeys passed and 9 skipped (Chromium and
  iPad WebKit).
- New unit tests `player/classes/paladin.test.ts` (5): the features at each level; the hands,
  the channel and the auras with the hero's numbers; the plain names; the class's spells at the
  third, fifth and ninth levels, their dice, and none in a world without magic; the fifth level's
  second attack and slots. In `hero-builds.test.ts`: the builds' armour class, a Cleric made a
  Paladin with and without magic, a Cleric who stays one keeping the edition's spells.
- The library's test (all 53 books): builds of the heroes' own classes, every fight inside its
  band with the Paladins counted; the longest hero's code is 1,842 characters of the 2,000.
- Journey `tests/table/paladin.spec.ts` (Chromium and iPad WebKit): a Paladin's card in the
  journeys' second book — the class line, armour class 16, the hands three of three, the channel
  two of two, the oath's mark, the smite's plain name, four of the class's spells.

## Not checked

- The 31 choices against the heroes' portraits: a Paladin wears heavy armour, and a picture drawn
  for a Cleric in a robe may not show it.
- The class at a real table.

## Limits

- The hands' store is marked in fives: the rules let any number of hit points be spent.
- «Найти скакуна» is named by the Faithful Steed but is not among the card's spells.
- The Paladins took 31 of the Clerics' spare heroes — more than half, since many descriptions
  called for the class — leaving the Druid fourteen books.
- Not merged, not deployed.
