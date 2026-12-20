# 0080. The hero's belongings and conditions, the table's pause, awake screens

- Status: **Accepted** 2026-12-01 by the owner's «И то и другое»
  (`reviews/OWNER_TABLE_COMFORT_NEXT_2026-12-01.json`) to the session's list; every detail below is
  the session's (S) and stays the owner's to overrule.
- Amends: ADR 0079 (the card's kept state), ADR 0077 and ADR 0078 (the relay passes a third
  message, `pause`).

## Decision

1. **The purse.** Five coins of the SRD (пм, зм, эм, см, мм) on the card, given and spent by a
   number on the same keypad sheet as hit points; spending more than there is is refused in words;
   the total is shown in gold. Coins are whole numbers up to 999 999 a kind.
2. **Found things.** Under the book's equipment, «Найдено»: a name (required, 80 characters) and a
   note (300); written, changed and taken off on one sheet. Taking off asks no second time: it is a
   line the player wrote, and the sheet's «Убрать» is the decision.
3. **Conditions on the card.** The player marks what the DM says. The card applies only what the
   rules make certain for its own rolls: Exhaustion −2 a level on every d20 roll and −5 feet a
   level; disadvantage on attacks from Blinded, Frightened, Poisoned, Prone, Restrained; advantage
   from Invisible; disadvantage on ability checks from Poisoned and Frightened; advantage and
   disadvantage cancel; speed 0 under Grappled, Restrained and the other stopping conditions. Death
   saving throws keep their natural 10. The tags say under the hit points what the card counts. A
   Long Rest takes one level of Exhaustion and the Unconscious. The DM's fight keeps its own
   conditions on the figures; the card's do not travel.
4. **A pause from a phone.** «Пауза» in the card's header (only with a room): a sheet says the DM
   will see «Кто-то за столом просит паузу» without a name; the relay checks only `{v, campaign}`
   and writes the object anew, so no hero rides along; the book shows the notice at its top until
   «Понятно», never on the TV; the phone says whether the book heard it.
5. **Awake screens.** The book, the TV and the card hold a Screen Wake Lock while open in front and
   take it again after the page was hidden; a browser without it changes nothing.

## Consequences

- Deploying needs the relay's new route as well as the static client.
- Exhaustion on a death saving throw is not applied (the natural 10 decides); the DM rules on it.
