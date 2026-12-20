# Offline Stage 1700 — journeys for the four casting classes: completion report

Authority: `reviews/OWNER_TABLE_MORE_STAGES_2026-12-03.json` (item 7), work order
`work-orders/OFFLINE_1700.md`. Branch `claude/offline-1700-class-journeys` on
`claude/offline-1690-casters`.

## What changed

- `tests/table/new-classes.spec.ts` (4 journeys, Chromium and iPad WebKit), each hero of the
  Lighthouse given the class by the DM's choice (Stage 1680) rather than a third book built for
  the journeys:
  - **Финн a Bard**: the College of Lore on the plate, three inspirations, Jack of All Trades'
    +1, Cutting Words rolling a к6 and spending an inspiration, «Злая насмешка» with its save;
  - **Ася a Druid**: Land's Aid spending a Wild Shape and a Short Rest giving it back, «Лунный
    луч» at 2к10;
  - **Тэс a Sorcerer**: the Draconic Sorcery, the Innate Sorcery twice a day, «Цветной шарик» at
    3к8, the dragon's hit points;
  - **Мика a Warlock**: the Fiend Patron, the blast at 1к10+3 a beam, a pact slot spent and given
    back by a Short Rest, which says so.
- With Stage 1690's `casters.spec.ts` (the Font of Magic) every new casting class has its card
  opened by a journey.

## Checks

- The four journeys pass in both browsers; the full validation runs on the stack's top.

## Limits

- The classes are given to the Lighthouse's heroes; a book's own Bard (nine books) is opened by
  the same code with its own build.
- Not merged, not deployed.
