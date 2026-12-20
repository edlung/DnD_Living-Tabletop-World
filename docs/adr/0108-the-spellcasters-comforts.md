# 0108. The spellcasters' comforts: a higher slot's roll, and the Font of Magic by presses

- Status: **Accepted** 2026-12-03 by the owner's «3–7» (`reviews/OWNER_TABLE_MORE_STAGES_2026-12-03.json`,
  item 6). Every detail below is the session's and stays the owner's to overrule.
- Amends: ADR 0090 (spells on the card), ADR 0105 (the Sorcerer).

## Decision

1. **A higher slot's roll is counted on the card** (`player/upcast.ts`): where a spell's higher
   slot adds dice of its own kind, each circle the hero has slots of above the spell's own gets a
   press «Ячейкой N-го: …» with the dice counted, a Life cleric's healing with its bonus of that
   circle. A spell whose higher slot does other things (more targets, more darts, longer) keeps its
   words only.
2. **The Font of Magic by presses** (`player/font-of-magic.ts`): «Ячейку в единицы» spends a slot
   of a circle for as many points; «Единицы в ячейку» spends points by the class's table for a
   slot, from the level the table allows. A slot made from points is a spent slot given back: the
   card never shows more slots than the sheet's. A press that cannot be done now is greyed.
3. **The Druid's beast forms** (offline Stage 1770; left out at first, for want of a readable
   source): with a PDF reader installed (poppler, through Homebrew, on the owner's «1»), the SRD
   5.2.1's «Animals» were read column by column, and fourteen beasts are on the Druid's card
   (`player/beasts.ts`) by the Beast Shapes table — rating 1/4 and no flying from the 2nd level,
   1/2 from the 4th, 1 and flying from the 8th — each with its armour class, speeds and attacks to
   roll. The Giant Eagle is a Celestial in 5.2.1 and is not among them.

## Consequences

- A player rolls a higher slot's spell with one press and marks the slot as before.
