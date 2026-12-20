# Work Order — Offline Stage 1600: several groups of players for one book

Authority: the owner's «давай не выкладывай, а приступай к следующему этапу»
(`reviews/OWNER_TABLE_BETWEEN_EVENINGS_2026-12-02.json`), finding 13 of the second readiness pass.
Branch `claude/offline-1600-groups` from main fb2fdd63. ADR 0098.

## Deliver

1. A book led for more than one group of players on one device: each group its own table — the
   open page, the journal, the fights, the heroes, the level, the room on the relay.
2. The shelf: which group a book's buttons open, the list of a book's groups, a new group from the
   first page, a group's name, a group taken off the device after a second press and with a copy
   kept.
3. Addresses and codes for the TV and the phones that carry the group.
4. The DM's book says which group it is open for.
5. Unit tests, a journey, the full validation and the layout audit.

## Boundaries

No change to the relay, the packs or the native shells. A device with one group per book keeps
its keys, codes and rooms as they are. No merge, no deployment.
