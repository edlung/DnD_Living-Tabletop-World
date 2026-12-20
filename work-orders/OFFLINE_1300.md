# Work Order — Offline Stage 1300: every party size in the pack

Authority: the owner's «Yes, all four» of 2026-11-30 to the review of gaps
(`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`, `gaps`). Branch `claude/offline-1300-party`, stacked
on Stage 1290.

## Deliver

1. The pack builder reads every table edition of a campaign, one per party size (`<n>-players`, and
   the older `original-party` and `four-players`), and the pack carries each size's party and its
   fights (`parties`, `defaultSize`); heroes are the union, each built once.
2. The DM's book picks the party size on its front page («Игроков»); the heroes' pages, the QR
   codes and the fights follow; the choice is kept on the device; a fight is kept per size.
3. Checks: the dry build of all 53 books asserts every size; a journey switches the size.

## Boundaries

Editions that leave out one named hero (`without-<hero>`) are not carried. The player's picker lists
every hero of the book.
