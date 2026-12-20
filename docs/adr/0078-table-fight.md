# 0078. The fight at the table, worked through

- Status: **Accepted** 2026-12-01 by the owner's answers (`reviews/OWNER_TABLE_FIGHT_2026-12-01.json`:
  «Делать сейчас»; «Книга подсказывает», «С телефонов игроков», all four additions). Points marked
  (S) are the session's and stay the owner's to overrule.
- Amends: ADR 0076 §1 (the fight of Stage 1250) and ADR 0077 (the relay carries a hero's status
  besides rolls); `ARCHITECTURE_INVARIANTS.md` 6 names the hit points beside the rolls, 1 keeps
  its words.
- Context: the table's fight (offline Stage 1250) rolls initiative, passes turns, keeps foes' hit
  points by ±1/−5/−10 and moves figures; the DM compares every attack with the armour class in his
  head, has no conditions, no death saving throws, cannot add a creature, does not see the heroes'
  hit points, and the fight is a half of a spread although the owner asked for the whole screen
  (2026-11-25).

## Decision

1. **The fight is one sheet.** Started, the fight leaves the spread: one sheet of map paper inside
   the binding, the bookmarks and the tray stay. At its head the round and the faces in the order
   of turns; the battle map takes the rest; the slip of the chosen figure lies beside the map where
   the screen has room for it and under it where it has not. How to run the fight and the foes'
   blocks open as a slip («Как вести бой»). Before the start and after the end the spread is as
   before.
2. **The book suggests, the DM decides.** A foe's attack: the DM presses the attack, then the
   target; the book rolls (only for the DM), adds advantage or disadvantage the conditions and the
   distance give and the cover the target stands in, and says hit, miss or critical against the
   armour class; the damage is one press, a critical doubles the dice; applying it is one more. A
   hero's attack: the player's roll arrives over the relay (or the DM types the number the player
   says), the DM points at the target, the book compares. Every suggestion can be overruled: the
   DM changes a hit point by hand, removes a condition, passes a turn.
3. **Rules are SRD 5.2.1 and pure** (`src/fight/`): fifteen conditions with their effect on attacks
   and speed, a duration in rounds counted at the end of the creature's turn, concentration (the
   check's difficulty after damage), death saving throws (10 or more a success, 1 two failures, 20
   one hit point back, damage at 0 a failure), distance in squares of 5 feet (a diagonal is 5 feet),
   reach and range, movement around occupied and difficult squares. Tested apart from the page.
4. **Heroes' hit points come from the phones (owner).** The card sends the hero's status (hit
   points, the maximum, death saving throws) to the table's room a moment after it changes (a run
   of presses is one message) and every 30 seconds while it is open; the book shows it in the fight with its age. The relay passes it as it
   passes a roll and forgets it; the book checks every field. Without the network the book says
   «хиты у игрока» as before; a hit on a hero is told to the table and the player marks it on the
   phone (the relay stays one way: a phone is never written to).
5. **Creatures join and leave.** Any foe of the book (from any of its fights) or a person of the
   book joins with initiative rolled, at the first free square near the map's middle; any figure can
   leave the fight; the active one can delay its turn behind the next.
6. **The log and the summary.** Every hit, miss, damage, fall, condition, arrival and departure is a
   line of the fight's log (the last 200 kept with the fight). Ending the fight shows its summary —
   rounds, who fell, damage dealt and taken by each — until the DM closes it. The books carry no
   challenge rating, so the summary gives no experience (S).
7. **The TV.** The board, the order with whose turn it is, a condition's name under a figure, a
   hurt or fallen figure, and the last public line: a hit or a miss; the damage only when a hero is
   hit. Never a foe's hit points, a difficulty or the DM's text.
8. **Old fights keep.** A fight saved by Stage 1250 opens with the new fields empty.

## Consequences

The relay gains `POST …/status` under the same limits as rolls, raised to 150 posts a minute from
one address and 240 into one room: a whole table posts from one home address; the relay on the VPS needs the new version
before phones' statuses reach the book (a deployment, the owner's). The native apps still do not use
the relay. Condition chips are words, not painted icons (S): painting them is a later job for the
book materials.
