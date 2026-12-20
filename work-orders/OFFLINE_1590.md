# Work Order — Offline Stage 1590: handing the heroes out

Authority: the owner's «Да» to queue 1 (`reviews/OWNER_TABLE_AT_THE_TABLE_2026-12-02.json`),
finding 12 of the second readiness pass. Branch `claude/offline-1590-handing-heroes-out` on
`claude/offline-1580-rest-area-saves`. ADR 0097. The last of the stack of Stages 1550–1590.

## Deliver

1. A status says its device; the relay passes the word when well-formed.
2. The DM's Heroes page says whose phone is there; two phones on one hero are said to the DM and
   to both phones.
3. «Мои герои» on the shelf of a player's device.
4. A larger code on a hero's page.
5. Unit tests, a journey, and the stack's full validation and layout audit.

## Boundaries

The book locks nobody out of a hero. No merge, no deployment; a deploy needs the relay's
`hub.ts` and `server.ts` (Stages 1550 and 1590).
