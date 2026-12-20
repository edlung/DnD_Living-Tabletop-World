# 0104. A book's fights are counted for the party that plays them

- Status: **Accepted** 2026-12-02 by the owner's answers on queue 3
  (`reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`: «Средние, финал трудный», then «Сначала уровни и
  бои»; finding 2 of the second readiness pass). Every detail below is the session's (S) and stays
  the owner's to overrule.
- Amends: ADR 0078 (the fight at the table), offline Stage 1300 (a book's fights by party size),
  ADR 0102 (the heroes' builds), ADR 0103 (the level of an evening).
- Context: the editions wrote their foes lightly and alike: a median foe had 14 hit points, armour
  class 12, one attack at +3 for 4.5. Counted for the heroes as they now are, a fight cost a party
  3 % of its hit points at the median and 19 % at the most — of 852 fights across the party sizes,
  none was a fight. A lone boss was the same for three heroes and for eight. No foe could do
  anything but strike.

## Decision

1. **The pack's builder counts every fight of every party size**
   (`scripts/table-packs/fight-balance.ts`), for the heroes of that party as their builds make
   them, at the level of the evening the fight stands in (ADR 0103).
2. **Two kinds of fight.** An ordinary one costs about a third of the party's hit points over
   three or four rounds; the book's last fight — the last in the order of its evenings — more than
   half over five. No single blow takes more than 45 % of the weakest hero's hit points: a foe
   that would hit harder attacks more often instead.
3. **It is a count, not a simulation**: what the heroes deal a round against the foes' armour (the
   best weapon, a fighter's second attack, a rogue's sneak attack, a caster's cantrip with the
   spells a fight is worth), what the foes deal against the heroes' armour, the foes falling one
   by one in the order of their hit points. A cleric makes the party's hit points go a tenth
   further.
4. **The foes stay who they are**: their number, names, pictures, kinds of attack and the shares
   of the fight's hit points and damage the edition gave them. The count gives the armour class
   (at least 11 + half the level), the attack bonus (proficiency + 2), the hit points and the
   damage dice — the attack's own die, as many as it takes.
5. **A fight's leader has a move**, the foe with most hit points: «Натиск», «Прикрыть» or
   «Отвлечь» in an ordinary fight; «Тяжёлый удар (перезарядка 5–6)» and «Собраться» in the book's
   last. The moves are words for the DM beside the attacks, in every book's own tone — nothing in
   them names a weapon — and the count takes the two of the last fight into account.
6. **The fight's page says what was counted** («Обычный бой. Расчёт для 4 героев 3-го уровня:
   около 4 раундов, отнимет около трети хитов партии»), and that the fight will be lighter or
   harder when the table's level is not the evening's.

**Amended by offline Stage 1760** (`reviews/OWNER_TABLE_COMFORT_2026-12-03.json`, item 6): the
count moved into the client (`apps/table/src/fight/balance.ts`, the pack builder imports it). When
the DM gives a hero another class at the table (ADR 0107), `atTable` counts the party's fights
again for the heroes at the table, at each fight's own level and of its own kind, over the foes as
the pack sized them (`fight-recount.ts`); for the book's own heroes this gives the pack's fights
back within a few hit points. The fight's page says «Пересчитан под классы героев за этим столом».

## Consequences

- Foes have several times the hit points the editions wrote (the starter book's keepers 56 where
  they had 10, its last guardian 172 where it had 32, for four heroes). A table that kept a fight
  begun before this pack keeps its old numbers in that fight.
- The count knows nothing of tactics, of terrain, of a table that forgets its spells or burns
  them all in the first fight, of a DM who spreads the foes' blows. It aims at the middle. **No
  fight has been played at a table with these numbers**; one real evening will say more than the
  count, and the two targets in `TARGET` are the place to turn it.
- A new class (Stages 1632–1639) is counted by its weapon until the count learns what else it
  does.
- The DM picks who plays (ADR 0101), but the fight is counted for the heroes the book wrote that
  number with: another pick of the same number shifts it a little.
