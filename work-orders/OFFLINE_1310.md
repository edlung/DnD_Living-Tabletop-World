# Work Order — Offline Stage 1310: the table levels up

Authority: the owner's «Yes, all four» of 2026-11-30 (`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`,
`gaps`, gap 2). The books tell the DM to offer level 4 and 5 during a campaign; the offline table had
no way to do it. Branch `claude/offline-1310-levels`, stacked on Stage 1300.

## Deliver

1. `apps/table/src/levels.ts`: a sheet at a higher level by the SRD 5.2.1 tables — hit points by the
   class's hit die average plus Constitution, spell slots of full, half and pact casters, a
   fighter's attacks; proficiency follows the level. Unit tests.
2. The DM's book: «Уровень героев» on the front page steps up (never below the campaign's level);
   the heroes' pages show the new numbers; the QR code adds `.<level>`.
3. The player's card: opens at the code's level, keeps a «Уровень» control of its own; the hit points
   kept on the phone gain what the new maximum adds.
4. The native apps and the shared cases accept `hero-<code>.<level>`.

## Boundaries

Spells known and class features stay as the campaign wrote them (the books give heroes no features
and six spells in all). Single-class sheets only, as every library hero is.
