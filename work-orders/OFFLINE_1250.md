# Work Order — Offline Stage 1250: the fight at the table

Authority: as Stage 1210 (`work-orders/OFFLINE_1210.md`). Program `docs/OFFLINE_TABLE_PLAN.md` §2
(Fights) and §10. Branch `claude/offline-1250-fight`, stacked on `claude/offline-1240-dice`.

## Deliver

1. **The fight's rules apart from the page** (`src/dm/fight-state.ts`), tested: figures where the
   book puts them, foes at full hit points and heroes' hit points left to their players;
   initiative for all (a tie to the higher bonus, then to the heroes); turns passing over the
   fallen and counting rounds; a foe's hit points between 0 and full; a figure kept on the grid.
2. **A battlefield without a battle map** (6 of 175 fights): the grid drawn as game markup from
   the book's battlefield — difficult ground hatched, cover marked.
3. **The DM's hands**: −1, +1, −5 and −10 on a foe; the fight kept on the device across a reload.
4. **Every fight of every book** started, turned and hurt in the built app, the TV showing the same
   figures and no hit point.

## Boundaries

As Stage 1210. Conditions, concentration and adding foes mid-fight stay outside this stage.
