# Offline Stage 1760 — the fights counted for the table's heroes: completion report

Authority: `reviews/OWNER_TABLE_COMFORT_2026-12-03.json` (item 6), work order
`work-orders/OFFLINE_1760.md`, ADR 0104 (amended). Branch `claude/offline-1760-fights-recounted`
on `claude/offline-1750-phone-diaries`.

## What changed

- **The count moved into the client**: `scripts/table-packs/fight-balance.ts` and its test are now
  `apps/table/src/fight/balance.ts` (`balance.test.ts`); the pack builder imports it from there.
- **Counted again at the table** (`fight-recount.ts`, called in `party.ts` `atTable`): when the DM
  gave a hero of the party another class (Stage 1680), each counted fight of the party is counted
  again for the heroes at the table — the fight's own level and kind, the foes as the pack sized
  them. The fight's page says «Пересчитан под классы героев за этим столом» (`dm/fight-gauge.ts`).
- Also: the class word's handling moved from `player/card.ts` to `player/card-table.ts`
  (`withClassWord`), keeping the card at 500 lines.

## Checks

- Format, lint, types; the full validation on the stack's top.
- New unit tests `scripts/table-packs/recount.test.ts` (2): over the Lighthouse's packed fights the
  count run again for the book's own heroes gives the pack's foes' hit points back within 15 % and
  the cost within 6 points; a party of Wizards gets other numbers and a cost between 20 % and 45 %.
- New journey `tests/table/fight-recount.spec.ts` (both browsers): Финн made a Wizard, the first
  fight says it was counted again and its keeper's hit points change. `fight-count`, `fight` and
  `party` pass beside it.

## Limits

- A fight already begun keeps its numbers; only a fight not begun is counted again.
- Not merged, not deployed.
