# 0095. The book's word to the cards: one route for small messages, and the fight's turn the first of them

- Status: **Accepted** 2026-12-02 by the owner's «Да» to queue 1 of the further stages
  (`reviews/OWNER_TABLE_AT_THE_TABLE_2026-12-02.json`); every detail below is the session's (S) and
  stays the owner's to overrule.
- Amends: ADR 0077 (the relay), ADR 0084 (the DM's conditions go to the cards on a route of their
  own); `ARCHITECTURE_INVARIANTS.md` 6.
- Context: a player's card showed nothing of the fight but its own hero's conditions — not whose
  turn it is, not the round. Each thing the book told the cards so far (conditions, a hero's copy,
  the level and names) got a route of its own in the relay, each with its own shape check there;
  the stages after this one add more such words (a thing handed to a player, a roll asked for, a
  rest for all).

## Decision

1. **One route for the book's small words**: `POST …/tell`, heard on the cards' side of the room.
   The envelope is `{ v: 1, campaign, kind, to, body }` — a kind's short name (`[a-z-]`, 2–20), the
   hero it is for or `null` for all, a body that is an object. The relay checks the envelope and
   the ordinary body's limit (4 KiB), passes the body as it is and stores nothing, as for a far
   TV's screen (ADR 0092 §2).
2. **A card trusts neither the relay nor the book.** It takes its own book's word, for its own
   hero or for all, only of the kinds it knows, and each kind's reader checks every field of the
   body anew. An unknown kind is dropped: an older card and a newer book stay compatible.
3. **The fight's turn** (`kind: 'turn'`): the round, the acting figure's name as the TV says it,
   the hero whose turn it is and the hero right after — by the heroes' keys. No hit points, no
   armour class, no initiative number, no word of the DM's: only what the TV shows anyway. Sent a
   moment after the turn changes, again every 20 seconds while the fight goes on, and once «no
   fight» when it ends.
4. **On the card** a line under the header stays in view: «Ваш ход!» (and the phone hums once,
   where it can and the card's sound is on), «Вы следующий — ходит …», else «Ходит …», with the
   round. A line not heard for 75 seconds is taken away: a phone that lost the table must not go
   on saying «Ваш ход».
5. **It needs the internet**, as every word between the book and a phone does; with none, the
   card shows no line and the table says the turn aloud, as before.

## Consequences

- The conditions, the copies and the level keep their own routes; nothing of theirs moves.
- A deploy of this stage needs the relay's `hub.ts` and `server.ts` with the client.
