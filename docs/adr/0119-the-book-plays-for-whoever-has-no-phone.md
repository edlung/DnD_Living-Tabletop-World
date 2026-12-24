# 0119. The book plays whole for whoever has no phone, and tells a phone what the table saw

- Status: **Proposed** 2026-12-23. The owner asked for the product to be polished without loss of ease
  (`reviews/OWNER_GRIMOIRE_2026-12-23.json`, the last of his words there); every detail below is the
  session's and stays the owner's to overrule.
- Amends: ADR 0078 (the fight at the table), ADR 0096 (a saving throw asked of the phones), ADR 0116 (the
  board on the players' phones). Both clients read it: the rules live in `dm/` and `fight/`.
- Context: a master of ten years led a fight in the book (`reports/GRIMOIRE_5_2026-12-23.md`). A Warlock
  without a phone could only stab with a dagger, a Rogue had no Sneak Attack, a burst over three figures
  took about fifteen presses, a save thrown on a phone never told him its number, and the player never
  learnt whether her blow had landed.

## Decision

1. **A hero the master plays for has the class's spells** (`dm/fight-attacks.ts`): those with an attack
   roll stand among the attacks, after the weapons; those saved against are thrown as a burst that knows
   its saving throw and difficulty. Slots are not counted here: the master says what is spent. A Rogue's
   extra dice are offered on a hit with a light or a ranged arm; whether it is fair is the master's word.
2. **A burst with a difficulty decides by itself.** The book throws the saves of foes and of heroes
   without a phone in one press; a phone's answer comes to the same list. The number stands beside the
   name, whole or half follows from it, and one press changes it.
3. **A dagger, a handaxe and a spear can be thrown** 20 feet, 60 with disadvantage.
4. **Knocked down lasts until one stands up**: only a number of rounds the master names ends it.
5. **The phone hears the line the TV shows** (`remote/field.ts` `said`): who struck whom and whether it
   landed. It is the public line, so the knowledge boundary stays where it was: no hit points of foes,
   no difficulty, nothing of the master's. An older phone does not read the field and works as before.
6. **Words name no gender**: «Смотритель → Финн: 6 урона», «падает», «раны» — a name comes from a book
   and nobody asks it.

## Consequences

- The present client gets the same rules on its own slips; its tests of the words were changed with them.
- A trait of a foe («Прикрыть») is still only read, never applied: its words are free text in the packs.
