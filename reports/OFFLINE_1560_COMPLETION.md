# Offline Stage 1560 — a shorter way through the hero's card: completion report

Authority: `reviews/OWNER_TABLE_AT_THE_TABLE_2026-12-02.json`, work order
`work-orders/OFFLINE_1560.md`. Branch `claude/offline-1560-shorter-card` on
`claude/offline-1550-your-turn`.

## What was wrong

On a 375 × 812 phone the card was five and a half screens long; the portrait filled the first
screen, the attacks began on the third, and nothing led from one part to another.

## What changed

- **A banner portrait** below 960 px (16:10, at most 30 % of the screen's height): on 390 × 844 the
  hit points end at 700 px, above the dice.
- **The order** (`player/card.ts`): attacks, class features, spells, then «Характеристики» (the
  six abilities with their saving throws and the proficiency line, moved from the hero's side into
  a panel) and the skills, the rest, the purse, the equipment, «Кто ты».
- **The head** (`.player-head`, `player/card-jumps.ts`, `styles/card-head.css`): the header, the
  jumps and the turn's line stay in view together. Five jumps fit one line from 375 px (each 40 px
  high); at 320 px the row scrolls. A jump the hero has no part for is not shown. The head's
  height goes to the styles (`--head-h`), so a part lands under it.
- At 350 px and narrower the abilities stand in two columns, so «Телосложение» is not cut; on a
  wide screen the hero's side is sticky beside the long column.

The card is not shorter by its length (a cleric's, with its spells, is longer than a fighter's);
it is shorter by the way: what a turn needs is one press from anywhere.

## Checks

- Journey `tests/table/card-head.spec.ts` (Chromium and iPad WebKit, a 390 × 844 phone): the hit
  points above the dice and the banner's height; the order of the panels; five jumps on one line,
  each a full target; three jumps bring their parts under the head, which stays at the top; a
  fighter has no «Магия»; a saving throw rolls from the new panel.
- All 74 Chromium journeys passed after the card's parts moved.
- Seen at 390, 375, 320 and 1180 in the preview; the abilities' names measured at 375 and 320.
- The full validation and the layout audit are run once for the stack and reported with the last
  stage.

## Limits

- The Safari note and the level row still stand between the head and the banner; the attacks
  begin just under the first screen on a 390 × 844 phone.
