# Offline Stage 1400 — the DM's conditions on the player's phone: completion report

Authority: the owner's choice of 2026-12-01 (`reviews/OWNER_TABLE_NEXT_STAGES_2026-12-01.json`),
work order `work-orders/OFFLINE_1400.md`, ADR 0084. Branch `claude/offline-1400-dm-conditions`,
stacked on Stage 1390 (PR 146); it carries the fix of PR 147.

## What changed

- **The relay** (`apps/relay/src/`): each room has a cards' side — `GET …/cards` for the phones,
  `POST …/conditions` from the book, up to 16 cards a room; `readConditions` checks the shape (12
  heroes, 20 conditions each, short names, whole rounds) and writes it anew. A listening phone never
  counts as a book.
- **The book** (`dm/tell-cards.ts`, called from `fight-store.ts`): after a change of a started fight
  one message with every hero's conditions and concentration, again every 30 s while any hero has
  any, once empty when the fight ends or is put away.
- **The card** (`remote/conditions.ts`, `listenCards`, `player/ailments.ts`): its own hero's
  conditions from the DM kept as `fromDm` beside the player's marks; tags show them as the DM's with
  rounds left; they count in the rolls (an attack while Poisoned is thrown with disadvantage), the
  speed and Exhaustion; the player cannot take them off; the row flashes when they change.
- **Fix found on the way (PR 147, also here)**: Stage 1360's card classes `.cond-chip` / `.cond-lines`
  were the DM fight slip's names, so the card's pill style reached the fight's condition chips on
  the live site; the card's are now `.card-cond` / `.card-cond-lines`. Every class added in Stages
  1350–1390 was checked against the older stylesheets; no other shared name.
- Docs: ADR 0084, work order, `apps/table/AGENTS.md`, `apps/relay/AGENTS.md`,
  `docs/AI_CONTEXT_MAP.md`, `docs/PROJECT_WORKFLOW.md`.

## Checks

- format, lint, typecheck, context budget (no file over 500 lines), unit tests 321 (the relay's
  cards side in `server.test.ts`, `remote/conditions.test.ts`) — all pass.
- Journeys, Chromium and iPad WebKit: the whole table suite, 80 passed; one new in
  `tests/table/dm-conditions.spec.ts` (Poisoned for two rounds from the DM's fight reaches the phone
  as the DM's, the attack thrown with disadvantage, the player cannot take it off, the DM takes it
  off and it goes).

## Not verified

- Phones on one Wi-Fi with the deployed relay; a party of more than four phones; the native apps
  (no relay).

## Open

- Deploying Stages 1370–1400 needs the static client and the relay's `hub.ts`/`server.ts` (Stage
  1400's routes). Merging and deploying are the owner's.
