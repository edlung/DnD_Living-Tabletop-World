# Work Order — Offline Stage 1670: the check of a device

Authority: the owner's «Делай 1 и 2» (`reviews/OWNER_TABLE_DIARY_CHECK_2026-12-03.json`). Branch
`claude/offline-1670-device-check` on `claude/offline-1660-evening-log`. ADR 0106 (§5–6).

## Deliver

1. A page `#check` that tries what the table uses on this device and says each thing in words.
2. Three verdicts: the DM's book, the TV, a player's card.
3. The result in the diary, and the diary to a file from the page.
4. Ways in: the shelf, and a card's «Как играть».
5. Unit tests of the judgement, journeys of the page (one as an iPhone older than the floor);
   the page looked at in a browser.

## Boundaries

Nothing sent but the relay's health question the page asks. No change to the relay, the packs
or the books. No merge, no deployment.
