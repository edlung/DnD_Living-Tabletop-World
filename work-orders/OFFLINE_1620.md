# Work Order — Offline Stage 1620: older TVs and iOS 15

Authority: the owner's «следующий этап?» (`reviews/OWNER_TABLE_OLDER_SCREENS_2026-12-02.json`),
finding 16 of the second readiness pass. Branch `claude/offline-1620-older-screens` on
`claude/offline-1610-evening-for-players`. ADR 0100. The last stage of queue 2.

## Deliver

1. Measure what an older browser cannot read in the built client.
2. A stated floor for the card, the shelf and the TV, and for the DM's book.
3. Scripts that load and run on the floor.
4. Styles that keep their look on the floor and are unchanged above it.
5. A check of the floor on every build, a journey that plays an old browser, unit tests, the full
   validation.

## Boundaries

No change to the relay, the packs or the native shells. No old browser is downloaded. No merge,
no deployment.
