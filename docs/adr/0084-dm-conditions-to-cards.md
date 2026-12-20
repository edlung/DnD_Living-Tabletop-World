# 0084. The DM's conditions on the player's phone

- Status: **Accepted** 2026-12-01 by the owner's choice (`reviews/OWNER_TABLE_NEXT_STAGES_2026-12-01.json`);
  every detail below is the session's (S) and stays the owner's to overrule.
- Amends: ADR 0077 (the relay gets a second side to each room, from the book to the cards) and ADR
  0078 (the fight's conditions on heroes reach the cards); ADR 0080 §3 (the card's conditions are no
  longer only the player's marks).

## Decision

1. **A room has two sides.** The book listens on `…/events` and hears the cards' rolls, statuses
   and pauses; the cards listen on `…/cards` and hear what the book sends. A post's answer counts
   the listeners of its own side, so a phone never makes a card think the book is open.
2. **One message for the book's heroes**: each hero's conditions with their rounds left (or none)
   and concentration, sent a moment after a fight changes, again every 30 seconds while any hero has
   any (a phone opened later catches up), and empty when the fight ends or is put away. The relay
   checks only the shape and the sizes; the card takes its own hero and known conditions only.
3. **The card keeps the DM's apart** from the player's marks: shown as the DM's with their rounds,
   counted in the rolls, the speed and Exhaustion (at least one level when the DM marked it), and
   not removable on the phone.
4. The book's secrets stay in the book: no foe's numbers, no DM text travel; only the heroes' own
   conditions, which the table sees on the TV already.

## Consequences

- Deploying needs the relay's new routes with the client. A book with the relay unreachable sends
  nothing; the player marks conditions as before.
