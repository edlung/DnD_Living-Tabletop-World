# Offline Stage 1636 — the Bard: completion report

Authority: `reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`, work order
`work-orders/OFFLINE_1636.md`, ADR 0105 (§11). Branch `claude/offline-1636-bard` on
`claude/offline-1635-ranger`. The fifth of the eight classes.

## What changed

- **The class on the card** (`apps/table/src/player/classes/bard.ts`): the Bard's features for
  levels 1 to 20 and the College of Lore's — the Bardic Inspiration, as many as the hero's
  Charisma, with the die of its level, back after any rest from the fifth level; Countercharm,
  Magical Secrets, Words of Creation; Cutting Words, which spends an inspiration and rolls its
  die; Magical Discoveries; Peerless Skill. In a book without arms the inspiration is
  «Воодушевление».
- **Jack of All Trades in the sheet's sums** (`apps/table/src/sheet.ts`): from the second level
  a Bard adds half the proficiency to a skill it has none in, and to the initiative.
- **Four spells the card lacked** (`player/spells-more.ts`): «Злая насмешка», «Диссонирующий
  шёпот», «Огонь фей», «Гипнотический узор», and the Bard's set by level; of the spells Magical
  Discoveries lets a Bard choose the card takes «Огненный шар» and «Контрзаклинание».
- **Three builds** — minstrel, storyteller, envoy (armour class 13, 13, 14) — each with six
  skills, two of them by Expertise, and two spells.
- **A Rogue of a book becomes a Bard** in nine books: the spare Rogues the Monk and the Ranger
  left. Seven of the nine have spells; two are in books whose heroes cast nothing.
- **The count of a fight** knows the class (`scripts/table-packs/fight-balance.ts`).

## Checks

- `pnpm run validate` on the branch: format, lint, types, context budget (411 files, none over
  target), 514 unit tests, the build, the floor, 199 journeys passed and 9 skipped (Chromium and
  iPad WebKit).
- New unit tests `player/classes/bard.test.ts` (4): the features at each level; the
  inspiration's uses, die, rest and plain name, and what Cutting Words spends; Jack of All Trades
  in a skill and the initiative, and not for another class; the class's spells at the third,
  fifth and sixth levels with their dice. In `hero-builds.test.ts`: the builds' armour class, a
  Rogue made a Bard with a full caster's slots, and a Bard of a world without magic.
- The library's test (all 53 books): builds of the heroes' own classes, every weapon pictured,
  every fight inside its band with the Bards counted.
- A Bard's card looked at in a browser (thorn-abbey, Ника Орс) at 766, 390, 320 and 1440 px: the
  layout audit finds no error; the class line, the features, the spells by circle, the
  initiative and the skills read as written above.

## Not checked

- **No journey opens a Bard's card**: the journeys build two books, and neither has a spare
  Rogue left.
- The choices against the heroes' portraits; the class at a real table.

## Limits

- Nine books only: a book gives a class one spare hero, and the Rogues' went to the Monk and the
  Ranger first.
- The spells of Magical Secrets and Magical Discoveries are a player's choice; the card names two.
- Not merged, not deployed.
