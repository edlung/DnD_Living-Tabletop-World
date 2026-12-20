# Offline Stage 1580 — a rest for all, damage to several, a hero's saving throw: completion report

Authority: `reviews/OWNER_TABLE_AT_THE_TABLE_2026-12-02.json`, work order
`work-orders/OFFLINE_1580.md`. Branch `claude/offline-1580-rest-area-saves` on
`claude/offline-1570-hand-to-a-player`.

## What changed

- **«По области»** (`dm/fight-area.ts`, a fifth tool of the fight's sheet): the slip lists the
  figures in the fight; a press marks «весь урон», a second «половина», a third takes the mark
  off — on the list or on the map; the fight's keypad types the number; «Нанести» is the fight's
  own `damage` for each, a saved figure by half rounded down. The concentration checks it asks for
  are said on the slip. It is one step of «Отменить» (`fight.ts` commits it once).
- **A saving throw asked of the heroes**: «Попросить спасбросок на телефонах» on that slip opens
  Stage 1570's ask with the six saving throws.
- **«Объявить отдых»** (`dm/hand-ui.ts` `restSlip`, on «Как вести игру» and an evening's ending):
  «Короткий (час)» or «Долгий (ночь)»; the word `rest` goes to every card (`remote/hand.ts`
  `readRest`), which says «Мастер объявил … отдых» with «Отдохнуть» — a press on the card's own
  rest sheet. A long rest makes whole the heroes the DM keeps by hand (`fight-store.ts`
  `restByDm`). With no relay the slip says to tell the table aloud and still does the DM's part.
  A rest called is a line of the evening's log.

## Checks

- Unit tests `dm/fight-area.test.ts` (the mark's three states; whole, half and nobody else; a
  concentration check; a hero's hit said and the phone's hit points left alone; no damage, no
  change) and `remote/hand.test.ts` (the rest's word).
- Journey `tests/table/area-rest.spec.ts` (Chromium and iPad WebKit): a burst of 7 leaves one
  keeper at 3 of 10 and the saved helper at 7 of 10, «Отменить» brings both back; a long rest
  called from «Как вести игру» reaches the phone, and «Отдохнуть» opens the card's long rest.
- The full validation and the layout audit are run once for the stack and reported with the last
  stage.

## Limits

- The burst takes one number for all; different damage for different figures is still figure by
  figure.
- A hero's hit points on a phone are not changed by the burst: the player lowers them, as with a
  single hit.
- A rest's dice and features are each player's to press; the book does not know who rested.
