# Work Order — Offline table: players' rolls on the TV over a relay

Authority: the owner's «вариант 1» of 2026-11-30 (`reviews/OWNER_TABLE_RELAY_2026-11-30.json`),
ADR 0077. Branch `claude/table-relay` from `main` 3eef0329.

## Deliver

1. `apps/relay`: a stateless relay with no dependencies (Node's `http`): a room's listeners
   (Server-Sent Events) and a roll posted to the room, passed on to them; nothing stored, nothing
   logged of a roll; limits on size, rooms, listeners and rate. Unit tests.
2. The DM's book makes a room for its book on the device and puts it into every hero's QR code
   (`~<room>` after the fragment); while the book is open and the network is there it listens and
   throws each player's roll on the TV (through `link.ts`, as the DM's own public rolls).
3. The player's card remembers the room from the code; every roll goes to the room unless the
   player turns «На ТВ» off; the card says whether the table heard it. Without a network nothing
   changes: the roll stays on the phone.
4. The DM's side checks a roll from the relay field by field and counts its total itself; the TV
   shows the hero's name, what is rolled, the dice and the total.
5. Deployment files for the VPS (`apps/relay/deploy/`): a container beside the static site and the
   edge proxy's route `/relay/*`.

## Boundaries

The native apps (`ltw://table`, `ltwplayer://`) do not post to the relay in this stage (another
origin; the web version only). No account, no stored roll, no text from the relay rendered
unescaped. Everything that worked offline still works offline.
