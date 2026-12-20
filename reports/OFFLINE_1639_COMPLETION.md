# Offline Stage 1639 — the Warlock: completion report

Authority: `reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`, work order
`work-orders/OFFLINE_1639.md`, ADR 0105 (§15, §16). Branch `claude/offline-1639-warlock` on
`claude/offline-1638-sorcerer`. The last of the eight classes.

## What changed

- **The class on the card** (`apps/table/src/player/classes/warlock.ts`): the Warlock's features
  for levels 1 to 20 and the Fiend Patron's — the Eldritch Invocations, the Pact Magic, Magical
  Cunning, Contact Patron, the Mystic Arcanum; the Dark One's Blessing, the patron's spells, the
  Dark One's Own Luck, Fiendish Resilience, Hurl Through Hell. The invocations are a player's
  choice: the card takes one for each the class's table gives, ten by the eighteenth level. In a
  book without arms the patron's features are named without the Dark One.
- **The Pact Magic**: slots of one circle (`levels.ts` had them), back after a Short Rest
  (`player/hero-state.ts` `endShortRest`); the spells panel's hint and the Short Rest's sheet
  say so.
- **The blast in beams** (`player/spells.ts` `spellDice`): «Мистический заряд» rolls one die a
  beam at every level, with the hero's Charisma from the second level (the Agonizing Blast).
- **Six spells the card lacked** (`player/spells-more.ts`): «Мистический заряд», «Ядовитые
  брызги», «Сглаз», «Адское возмездие», «Внушение», «Зловонное облако», and the Warlock's set by
  level with the patron's.
- **Three builds** — hexer, seeker, emissary (armour class 13, 13, 14).
- **A Wizard of a book becomes a Warlock** in 16 books: the spare Wizards the Sorcerer left,
  where the book's heroes cast spells and the book is written for twelve and older
  (`CLASS.fromAge`; every such book is, today).
- **The count of a fight** knows the class.
- **Found on the way and mended**: a Long Rest left the spent spell slots marked on the card
  until it was opened again — the repaint looked for a class the slots never had
  (`player/card-comfort.ts`). The state was right; the page was not.

## Checks

- `pnpm run validate` on the branch: format, lint, types, context budget (417 files, none
  over target), 530 unit tests, the build, the floor, 201 journeys passed and 9
  skipped (Chromium and iPad WebKit).
- New unit tests `player/classes/warlock.test.ts` (5): the features at each level; the number of
  invocations by the class's table; the pact's slots by level, back after a Short Rest and not
  for another class; the blast's roll at the first, third and fifth levels beside another
  cantrip's; the class's spells with the patron's, the blessing's number and its plain name, the
  luck's uses. In `hero-builds.test.ts`: the builds' armour class and a Wizard made a Warlock.
- New journey in `tests/table/spells.spec.ts`: a Long Rest clears the spent slots on the card.
  It failed before the mend and passes after, in both browsers.
- The library's test (all 53 books): builds of the heroes' own classes, every weapon pictured,
  every fight inside its band with the Warlocks counted.
- A Warlock's card looked at in a browser (thorn-abbey, Ольта Ренн) at 766, 390, 320 and
  1440 px: the layout audit finds no error. A pact slot marked, the Short Rest's sheet names the
  pact's slots, and the mark is gone after the rest.

## After the pull request

- The first run on GitHub stopped the journeys at their limit of 15 minutes with none failed
  (196 of them passed by then): the step had taken 11 to 13 minutes on the stages before, and
  this runner was slower. The limit is now 25 minutes (`.github/workflows`).

## Merged and deployed

- PRs 182–187 merged bottom-up on the owner's «Да, слить»: main `60159ec4`.
- Deployed on his «Да»: the library built again from main (53 books), the static release
  `/opt/ltw-table/releases/60159ec4` made current, and the relay's `hub.ts` and `server.ts`
  replaced (the old source kept as `/opt/ltw-relay/src.bak-20261202-classes`). The release
  before, `8d9c90eb`, stays on the server. This deploy carries queues 1, 2 and 3.
- On the live site: 53 books on the shelf; the cards of a Paladin, a Bard, a Druid, a Sorcerer
  and a Warlock open from the library with no console error; 23 journeys passed against it in
  Chromium — the rest called for the table, the groups, «В прошлый раз», the party, the fight's
  count, the three classes' cards, the spells and the Long Rest, and a player's roll reaching
  the TV through the new relay.
- A browser that opened the site before needs a second open to take the new build.

## Not checked

- **No journey opens a Warlock's card**: the journeys build two books, and neither has a spare
  Wizard.
- The choices against the heroes' portraits; the class at a real table.

## Limits

- The patron is the Fiend, the SRD's only one. Whether a hero of a quiet book of twelve and
  older should have such a patron is the owner's to say: `CLASS.fromAge` is the one number.
- A spell cast with a pact slot is stronger by the slot's circle; the card shows the spell's own
  dice and what a higher slot adds, and does not add it itself.
- Not merged, not deployed.
