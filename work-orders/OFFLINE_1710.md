# Work Order — Offline Stage 1710: the table kept by a code

Authority: `reviews/OWNER_TABLE_MORE_STAGES_2026-12-03.json` (item 3). Branch
`claude/offline-1710-table-by-code` on `claude/offline-1700-class-journeys`. ADR 0109.

## Deliver

1. A store of tables' ciphertext in the relay, on only with a folder, with its limits.
2. On the shelf: the table put under a code made on the device, and taken back by the code.
3. Encryption on the device; the server never sees the code or the table.
4. Unit tests of the store, the routes, the code and the sealing; a journey across two devices;
   the block looked at in a browser.

## Boundaries

The VPS's relay is changed only at the deployment the owner orders. No merge, no deployment here.
