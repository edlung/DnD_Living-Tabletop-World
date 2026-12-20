# 0096. The DM hands one player a thing and asks a phone for a roll

- Status: **Accepted** 2026-12-02 by the owner's «Да» to queue 1 of the further stages
  (`reviews/OWNER_TABLE_AT_THE_TABLE_2026-12-02.json`, finding 10); every detail below is the
  session's (S) and stays the owner's to overrule.
- Builds on: ADR 0095 (the book's word to the cards), ADR 0080 (the purse and found things are the
  player's own), ADR 0088 (the book keeps a copy of a hero's state).
- Context: the book could send a card nothing of the story. A found thing and coins were typed by
  the player from the DM's voice; a note for one player's eyes was a whisper or a paper; a handout
  went to the TV for all or to the printer; a call for a roll showed on the TV only.

## Decision

1. **Two kinds of the book's word**, each for one hero or — an ask only — for all:
   `gift` (`{ id, found?, coins?, note?, handout? }`) and `ask` (`{ id, kind, skill | ability }`).
   Nothing else of the relay changes.
2. **A gift is the story's, never the rules'.** A found thing (a name, a few words), coins of one
   kind, a note of up to 300 characters, a handout's title and text as the book has them. No hit
   points, no level, no condition travels this way.
3. **The card takes a gift once.** Its `id` is remembered; a gift heard again changes nothing, so
   the DM may send again to a phone that was away. A found thing and coins go into the card's own
   «Найдено» and purse — and so into the book's copy of the hero (ADR 0088); a note and a handout
   are kept in «От мастера» on the phone until the player throws them away (the last twenty).
4. **An ask never carries the difficulty.** It names a skill check, an ability check or a saving
   throw; the card shows «Мастер просит бросок: …» with «Бросить», which presses the card's own
   button for that roll, so the hero's numbers, advantage and conditions apply as ever. The result
   reaches the TV and the book the way every roll of the card does.
5. **The book says what it knows of the delivery**: how many phones of the table were there to
   hear, not whether that player read it. With none, it says so and the DM speaks aloud. A gift
   that went is a line of the evening's log.
6. **Only the web version**, where the relay is; in the apps the buttons are not shown.

## Consequences

- A player whose card was closed misses a gift until the DM sends it again.
- A note is on the phone in plain text; it is the player's from then on.
