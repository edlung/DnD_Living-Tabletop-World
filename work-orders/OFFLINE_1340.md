# Work Order — Offline Stage 1340: the fight, worked through

Authority: the owner's «Делать сейчас» and answers of 2026-12-01
(`reviews/OWNER_TABLE_FIGHT_2026-12-01.json`), ADR 0078. Branch `claude/offline-1340-fight` from
`main` 14a43766.

## Deliver

1. The started fight as one sheet across the book (ADR 0078 §1): the round, the faces in order, the
   battle map, the slip of the chosen figure, «Как вести бой», «Добавить», «Журнал», «На ТВ»,
   «Следующий ход», «Закончить бой». At a phone's width the slip goes under the map.
2. Rules in `apps/table/src/fight/`: conditions, attack outcome, advantage and disadvantage from
   conditions and distance, cover, critical damage, distance, reach, movement, concentration, death
   saving throws. Unit tests.
3. A foe's attack from its slip: target, roll, outcome, damage, apply. A hero's attack: the roll from
   the relay or typed in; target; outcome; the damage roll or number applied to the target.
4. Hit points by any number (damage, healing, temporary), conditions with rounds, concentration with
   the check's difficulty after damage, a foe's saving throw from its block.
5. Creatures added (book foes, book people), removed, a turn delayed.
6. The board: movement of the chosen figure, reach of its attack, difficult ground and cover from
   the book.
7. The log and the summary after the fight.
8. The phone: death saving throws at 0 hit points, the hero's status sent to the room; the book
   shows heroes' hit points from it. The relay passes `status`.
9. The TV: conditions, hurt and fallen figures, the last public line.
10. Journeys: the whole fight (attack, damage, condition, add, delay, end, summary), the TV kept
    free of foes' hit points, a phone's status and death saves reaching the book over the relay.
    The interface checked at 1440, 1024, 766 and 390 px.

## Boundaries

No deployment, no merge. No server state: the relay stays stateless. No painted condition icons in
this stage. Books are not changed (no challenge ratings added).
