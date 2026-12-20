# Work Order — Offline Stage 1400: the DM's conditions on the player's phone

Authority: the owner's choice of 2026-12-01 (`reviews/OWNER_TABLE_NEXT_STAGES_2026-12-01.json`),
ADR 0084. Branch `claude/offline-1400-dm-conditions`, stacked on Stage 1390.

## Deliver

1. The relay: a cards' side of each room — `GET …/cards` (the phones listen) and `POST
   …/conditions` (the book posts) — kept apart from the book's side so a listening phone never counts
   as a book; up to 16 cards a room; the message checked and written anew.
2. The book: after a change of a started fight, a moment after the last one, one message with each
   of the book's heroes' conditions (rounds left or none) and concentration; again every 30 seconds
   while a hero has any; once more empty when the fight ends or is put away.
3. The card: its own hero's conditions from the DM kept beside the player's marks; tags marked as
   the DM's (with rounds), counted in the card's rolls, speed and Exhaustion; the player cannot take
   the DM's off; the row flashes when they change.
4. Unit tests (the relay's check, the card's reading, the union with the player's marks) and a
   journey from the DM's fight to the phone and back.
5. With it, the fix of PR 147 (the card's condition chips renamed so they no longer restyle the
   fight's).

## Boundaries

No merge, no deployment (the relay's new routes go with it). Native apps have no relay.
