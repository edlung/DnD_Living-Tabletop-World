# Work Order — Offline Stage 1470: spells for clerics and wizards

Authority: `reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`, weak place 4 of the readiness check;
ADR 0090. Branch `claude/offline-1470-spells`, stacked on Stage 1460.

## Deliver

1. A spell book in the client: cantrips and circles 1–3 of the Cleric and the Wizard (2024 rules,
   SRD 5.2.1), 34 spells with what each rolls or asks.
2. The hero's card: «Заклинания» by circle with each circle's slots, every spell with its cast,
   range, line and rolls — the spell attack, the damage or healing, the saving throw with the DC.
3. A class's standard set by level beside the book's own spells; no spells for a hero whose book
   gave none.
4. The printed sheet: spells by circle in a paragraph each, slots on a line; one A4 page at every
   level.
5. Unit tests (the set by level, the dice, the worlds without magic) and a journey.

## Boundaries

No merge, no deployment. No relay change. No choosing or preparing spells on the card, no spells
above the third circle, no other classes.
