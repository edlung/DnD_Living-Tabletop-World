# Offline Stage 1470 — spells for clerics and wizards: completion report

Authority: `reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`, work order
`work-orders/OFFLINE_1470.md`, ADR 0090. Branch `claude/offline-1470-spells`, stacked on Stage 1460
(PR 156).

## What changed

- **The spell book** (`player/spells.ts`): 34 spells — 6 cantrips, 12 of the first circle, 8 of the
  second, 8 of the third — with `spellsOf` (the book's own and the class's set at the hero's level,
  by circle) and `spellDice` (a cantrip's dice by level, healing with the ability and Disciple of
  Life). `words.ts` no longer holds the three spells.
- **The card** (`player/card-spells.ts`, `styles/spells.css`): «Заклинания» by circle; a wizard of
  the 3rd level has 3 cantrips and 7 spells, a Life cleric 3 and 10; the 5th level opens Fireball,
  Counterspell, Spirit Guardians, Revivify. Slot marks are 28 px (were 22).
- **Paper** (`print/hero-sheet.ts`): a circle a paragraph, all slots on a line or two.
- The 2024 wording of every spell was checked against the published free rules before it was
  written (casting time, range, concentration, save, dice, higher slots).

## Checks

- Unit tests `player/spells.test.ts`: every spell whole; the sets at the 3rd and 5th levels; none
  for a hero without spellcasting; the dice.
- Journeys `tests/table/spells.spec.ts` (new) with `subclass`, `comfort`, `levels`, `hero-code` and
  `print` on Chromium and iPad WebKit. The printed sheets of «Маяк» at levels 3, 5, 9, 13, 17 and
  20: at most 934 of 1047 px (the first cut ran 6 px over at the 20th; the slots' line fixed it).
- Layout audit of the spell book on a wizard's and a cleric's card at 390, 320 and 1180: no
  finding.

## Not verified

- The printed sheets of the other 52 books at the 20th level (they are measured on the library
  build before a deploy).
- Balance of the fights against casters who now deal damage: the books' fights were written for
  heroes without it.

## Known limits

- No spells above the third circle and none for other classes; nothing is prepared or chosen.
