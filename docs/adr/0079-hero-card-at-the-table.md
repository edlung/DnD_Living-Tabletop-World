# 0079. The hero's card at the table

- Status: **Accepted** 2026-12-01 by the owner's «Делать сейчас»
  (`reviews/OWNER_TABLE_COMFORT_2026-12-01.json`) to the session's list; every detail below is the
  session's (S) and stays the owner's to overrule.
- Amends: ADR 0076 §5 (the player's card), ADR 0078 §4 (the card's status: unchanged on the wire).
- Context: on main 77c8f1b3 the player's card changes hit points only by one, has a Long Rest only
  inside the spells' panel (a Fighter or a Rogue has none), no Short Rest, no Hit Point Dice, no
  class features or their uses, no temporary hit points or Heroic Inspiration, and says nothing
  when the phone does not reach the table.

## Decision

1. **Hit points by a number.** The number on the card opens a paper sheet over it: a keypad and
   three outcomes, damage, healing and temporary hit points. The rules are SRD 5.2.1 and pure
   (`apps/table/src/player/hero-state.ts`): temporary hit points take damage first and do not add
   up; damage at 0 is a failed death save (two on a critical); damage that leaves as much as the
   maximum over kills at once; any healing ends the dying. The «−» and «+» stay for small changes.
2. **Rests for everyone.** A panel «Отдых» on every card. The Short Rest sheet spends Hit Point
   Dice one by one (the die plus Constitution, at least 1; none at full, at 0 or with none left)
   and at its end gives back what a Short Rest gives. The Long Rest sheet lists what returns and
   asks first: all hit points and Hit Point Dice, spell slots, feature uses; temporary hit points
   and death saves cleared; Heroic Inspiration stays.
3. **Class features of the library's four classes** (`player/features.ts`): what a player uses at
   the table, at the hero's level, with the hero's numbers in the line. Uses are marks that fill
   from the left; a feature's roll spends its use (Second Wind also heals). Features the sheet
   already counts, choices the sheet does not record, the subclass and Ability Score Improvements
   are left out. Another class shows no panel.
4. **Heroic Inspiration** is a switch beside the level.
5. **The link in words.** The card keeps the last answer of the relay: no link, the book closed,
   or heard. While it is not heard, the line under the header says what to do (name the result
   aloud) and a dot on «На ТВ» shows the state; it asks again after 10 s and on `online`. The
   DM's book puts a badge on the TV's miniature with the heroes heard in the last 75 s, red when
   the room is not reached; the miniature's menu says it in words; a link lost for 5 s after it was
   there, and found again, is a toast. The native apps have no relay and show neither.
6. **Nothing new travels.** The status message and the relay stay as ADR 0078 has them; temporary
   hit points, features, Hit Point Dice and inspiration live in the card's kept state on the phone
   (optional fields, so a card kept by an older version opens as it was) and go into the state
   file with the rest.

## Consequences

- A player keeps the whole hero on the phone; the DM's book still sees only hit points and death
  saves.
- Money, found items, conditions on the card, subclass features and other classes remain for later
  stages after the evening at a real table.
