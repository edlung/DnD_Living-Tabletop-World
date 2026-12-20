# Work Order — Offline Stage 1460: mistakes in a fight are taken back

Authority: `reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`, weak place 7 of the readiness check;
ADR 0089. Branch `claude/offline-1460-fight-mistakes`, stacked on Stage 1450.

## Deliver

1. «Отменить» at the fight's foot: one step of the DM's back (up to forty), keeping what the phones
   said since; the slip says what was undone.
2. Initiative typed on a figure's slip; the order follows, the turn stays.
3. A hero taken out joins again from «Добавить»; an ended fight goes on from its summary.
4. The shelf asks before a book is removed and before a state file is loaded.
5. Unit tests (the mending rules, the state file looked at before it is written) and journeys
   (`tests/table/mend.spec.ts`).
6. `fight.ts` stays under the 500 lines' target: the keypad's meaning moves to `fight-keys.ts`.

## Boundaries

No merge, no deployment. No relay change. No undo on the player's card; no creature of the DM's own
invention (a later stage if the owner wants it).
