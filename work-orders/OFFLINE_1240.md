# Work Order — Offline Stage 1240: the dice

Authority: as Stage 1210 (`work-orders/OFFLINE_1210.md`). Program `docs/OFFLINE_TABLE_PLAN.md` §4 and
§10. Branch `claude/offline-1240-dice`, stacked on `claude/offline-1230-tv`.

## Deliver

1. **Fair by construction, tested**: values from the device's cryptographic source with rejection
   sampling (no face favoured by the remainder), the source injectable for tests; every face of
   d4–d100 checked for evenness (chi-square, odds of a false alarm about 1 in 100,000);
   advantage and disadvantage keeping the right die and reading the natural; every die kind
   landing on every value whichever slot ends on top; a d100 as a tens and a units die that read
   the value; a d10's 10 shown as 0.
2. **Limits**: a group of at most 20 dice, a throw of at most 30, a modifier within ±99, in the
   book's formulas and in the tray; a subtracted die is not a roll and is left out.
3. **"Себе" and "На стол"**: the DM's throw stays in the book (Esc or «Закрыть»); the table's lands
   on the TV over its picture, its total at least a tenth of the TV's height, and goes by itself.
4. **Reduced motion**: the result at once, without the throw.
5. The throw's arithmetic (`src/player/throw-math.ts`) apart from the page, so it is tested.

## Boundaries

As Stage 1210.
