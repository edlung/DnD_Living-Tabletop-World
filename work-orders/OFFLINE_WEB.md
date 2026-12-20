# Work Order — the offline table's web version on every screen

Authority: the owner's «И сделай адаптивную веб-версию для всех экранов чтобы не зависеть от
приложений, если что-то пойдет не так.» of 2026-11-29 (`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`,
`removal`). Branch `claude/offline-web-every-screen`, stacked on Stage 1280. Not a stage of the
plan's table: a pass over `apps/table` so that a browser alone carries the table when an app fails.

## Deliver

1. Every screen of the client — the shelf, the DM's book with each of its parts, the hero picker,
   the player's card, the TV — usable at 320, 390 and 766 px wide, at 1024 × 768, 1440 × 900,
   1920 × 1080 and on a phone held wide (832 × 400): no sideways scroll, nothing cut, the reading
   area as large as the screen allows.
2. The DM's dice tray folds to one row on phones and short screens; the dice open from «Кубики».
3. The audit of the `ui-layout-audit` skill run at those sizes, its errors fixed; a browser journey
   that holds the phone sizes.

## Boundaries

Hosting the web version is the owner's (any static host: `apps/table/dist`). No change to the
packs, the dice's fairness or the native bridge.
