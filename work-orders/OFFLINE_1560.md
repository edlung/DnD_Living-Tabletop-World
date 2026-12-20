# Work Order — Offline Stage 1560: a shorter way through the hero's card

Authority: the owner's «Да» to queue 1 (`reviews/OWNER_TABLE_AT_THE_TABLE_2026-12-02.json`),
finding 9 of the second readiness pass. Branch `claude/offline-1560-shorter-card` on
`claude/offline-1550-your-turn`. No ADR: nothing of the architecture moves.

## Deliver

1. On a phone the portrait is a banner, so that the hit points are on the first screen.
2. The long column in the order a turn needs: the attacks, the class features, the spells, then
   the abilities with the saving throws (a panel of their own now) and the skills, the rest, the
   belongings.
3. A head that stays in view — the header, a row of jumps («Атаки», «Магия», «Умения»,
   «Проверки», «Вещи»; only the parts the hero has) and the turn's line of Stage 1550. A jump
   brings its part right under the head.
4. On a wide screen the hero's side stays beside the long column.
5. A journey.

## Boundaries

Every roll, number and press of the card stays as it was. No merge, no deployment.
