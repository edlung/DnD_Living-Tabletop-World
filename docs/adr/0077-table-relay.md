# 0077. Players' rolls on the TV over a relay

- Status: **Accepted** 2026-11-30 by the owner («вариант 1», `reviews/OWNER_TABLE_RELAY_2026-11-30.json`).
- Amends: ADR 0076 §1.2 (players' rolls stay on their phones) and `ARCHITECTURE_INVARIANTS.md` 6.
- Context: the TV is a second window of the DM's device; a player's phone has no way to it. The
  owner wants a player's roll thrown on the TV.

## Decision

1. **A relay, not a server of the game.** `apps/relay` passes a roll from a player's phone to the
   DM's book of the same room and forgets it. It holds no account, no state of a game, no book, no
   history; it logs no roll. A room is 128 random bits made by the DM's device; whoever holds the
   hero's QR code holds the room.
2. **Optional and additive.** The book listens only while it is open and online; the card posts only
   when it has a room and the network. Without either, the table plays as before and players say
   their numbers aloud. Nothing waits on the relay.
3. **The book stays the authority over what the TV shows.** The relay reaches the DM's book, never
   the TV; the book checks each roll (shape, dice faces, sizes) and counts the total itself, then
   sends it to the TV the way the DM's own public rolls go (`link.ts`). The TV still receives only
   what the DM's device sends.
4. **A player chooses**: «На ТВ» on the card turns sending off for secret rolls.
5. **Same origin**: the web version at `/relay/v1/` behind the site's proxy; the native apps stay
   without it for now (another origin).

## Consequences

Invariant 6 reads: nothing at the table needs the internet; players' rolls on the TV are the one
extra that uses it when it is there. The VPS keeps a small service (`apps/relay/deploy/`).
