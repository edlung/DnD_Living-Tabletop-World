# Work Order — Offline Stage 1500: the TV on another device

Authority: `reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`, weak place 9 of the readiness check;
ADR 0092. Branch `claude/offline-1500-tv-elsewhere`, stacked on Stage 1490.

## Deliver

1. The relay: a screens' side of each room — `GET …/tv` and `POST …/screen`.
2. The DM's book: «Телевизор на другом устройстве» in the TV's menu — a slip with the switch, the
   address as a QR code and in words, the count of screens that hear the book. While on, each state
   and roll goes to the relay, the state again every 15 seconds.
3. What leaves: a fight without its log or a number of hit points or armour class.
4. The far screen: `#tv-<book>~<room>` listens and reads every field anew.
5. Unit tests (what is sent, what is read and refused, the relay's routes) and a journey with two
   browsers.

## Boundaries

No merge, no deployment (the relay's `hub.ts` and `server.ts` go with the client). The web version
only; nothing changes for the second window or for the native apps. No sound on the far screen.
