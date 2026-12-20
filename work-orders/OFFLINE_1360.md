# Work Order — Offline Stage 1360: the purse, conditions on the card, a pause, awake screens

Authority: the owner's «продолжаем» and «И то и другое» of 2026-12-01
(`reviews/OWNER_TABLE_COMFORT_NEXT_2026-12-01.json`), ADR 0080. Branch
`claude/offline-1360-table-comfort` from `main` 63ec95fc.

## Deliver

1. The purse on the hero's card: the five SRD coins, each given or spent by a number on the
   keypad sheet; spending more than the purse holds is refused in words; the total in gold.
2. Found things under the book's equipment: a name and a note written on a sheet, changed and
   taken off from the same sheet; kept on the phone.
3. Conditions on the card: tags under the hit points open a sheet with the fourteen conditions,
   Exhaustion 0–6 and concentration. The card's own d20 rolls take Exhaustion's −2 a level; attacks
   take the disadvantage of Blinded, Frightened, Poisoned, Prone, Restrained and the advantage of
   Invisible; ability checks the disadvantage of Poisoned and Frightened; the two cancel. The speed
   shows Exhaustion and Grappled/Restrained. A Long Rest takes one level of Exhaustion and the
   Unconscious.
4. A call for a pause: «Пауза» in the card's header when the phone joined a room; a sheet says what
   the DM will see; the relay passes `pause` with the book only, never the hero; the book shows a
   notice at its top until «Понятно»; never on the TV.
5. The screens stay awake while open in front: the DM's book, the TV and the card (Screen Wake
   Lock, taken again after the page was hidden).
6. Unit tests (purse, conditions, the Long Rest, the relay's pause); journeys for the purse and
   found things, conditions on rolls, and the pause from a phone to the book; the interface looked
   at 1440, 390 and 320 px.

## Boundaries

No merge, no deployment. The DM's fight keeps its own conditions; the card's are the player's
marks and do not travel. No subclass features. Books are not changed.
