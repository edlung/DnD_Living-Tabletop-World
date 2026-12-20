# 0090. Spells on the card: a class's standard set beside the book's own

- Status: **Accepted** 2026-12-02 by the owner's «продолжаем работать над списком "Что мешает
  игре"» (`reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`); every detail below is the session's
  (S) and stays the owner's to overrule.
- Amends: ADR 0079 (the hero's card) and ADR 0085 (the subclass on the card).
- Context: the whole library names three spells (Healing Word, Detect Magic, Misty Step). A wizard
  in a fight had a quarterstaff at +1; a cleric healed with one spell. The class features the card
  shows already speak of cantrips and evocations the hero did not have.

## Decision

1. **The client holds a spell book** (`player/spells.ts`): 34 spells of the 2024 rules (SRD 5.2.1)
   for the Cleric and the Wizard — cantrips and the first three circles — each with its casting
   time, range, concentration or ritual, a line of what it does, and what is rolled: a spell
   attack, damage or healing dice, or the saving throw its target makes. The words are the client's
   own short ones, as the class features' are (ADR 0079); a book's words are not changed.
2. **A hero gets its class's standard set beside the spells its book names**: three cantrips; at
   the 3rd level six spells of the first two circles (a Life cleric also its domain's four); the
   third circle opens with its slots at the 5th level. The set follows the class tables loosely, so
   a card stays short. Nothing is chosen on the card: a table that wants other spells plays them
   by the book and the free dice.
3. **Only a hero its book made a spellcaster has any.** The forty clerics and wizards of the ten
   noir books have no spellcasting in their sheets — worlds without magic — and get none.
4. **The card rolls what the caster rolls.** A spell attack is a d20 with the spell attack bonus
   and takes the card's conditions like a weapon's; its roll and its damage reach the DM's fight as
   a hero's attack and damage do (ADR 0078). A cantrip's dice grow at the 5th, 11th and 17th
   levels; healing adds the spellcasting ability and a Life cleric's Disciple of Life. A saving
   throw is shown with the hero's spell save DC; the DM rolls it for the creature.
5. **Slots stay the player's to mark**, by circle, beside each circle's name. Slots of circles
   above the third strengthen the spells the card has: each says what a higher slot adds.
6. **On paper** a circle's spells are one paragraph of names with what is rolled, and all circles'
   slots a line or two, so a caster's sheet of the 20th level stays one A4 page.

## Consequences

- A caster's card is longer: about ten spells at the 3rd level, sixteen at the 5th.
- The card does not check what was prepared, upcast dice, concentration or components.
- Spells of the fourth circle and above, and other classes' spells, are not in the book.
