# 0097. Whose phone holds a hero: a status says its device, and a player's device remembers its heroes

- Status: **Accepted** 2026-12-02 by the owner's «Да» to queue 1 of the further stages
  (`reviews/OWNER_TABLE_AT_THE_TABLE_2026-12-02.json`, finding 12); every detail below is the
  session's (S) and stays the owner's to overrule.
- Amends: ADR 0078 §4 (a hero's status over the relay), ADR 0077 (the relay), ADR 0095 (a new kind
  of the book's word).
- Context: nothing kept two phones from opening one hero — two children read the same code, both
  cards sent that hero's hit points, and the book took whichever spoke last. The DM's Heroes page
  did not say whose phone was there. A player who closed the card had to find the DM's code again.
  The code on a hero's page was 160 px for about 105 modules: too fine to read without «Показать
  крупно».

## Decision

1. **A status says which device speaks**: `device`, ten random hex characters a device makes
   once and keeps (`device` in the table's own storage). The relay passes it when well-formed
   and drops it otherwise; it stores nothing, as before. The word names a browser on a device and
   nothing of its owner; it goes only where the hero's hit points already go.
2. **The book counts the devices heard for a hero in the last 75 seconds.** The Heroes page says
   «Телефон игрока не на связи», «на связи» or «Героя открыли два телефона». Two devices are said
   once to the DM and — as the word `twice`, a few times, since a phone that has just opened is not
   yet listening — to that hero's cards, which say «Этого героя открыл ещё один телефон» once a
   minute at most. The book does not choose between them and locks nobody out: the table settles it.
3. **A player's device remembers the heroes it opened** (`myheroes`, the newest eight): the name,
   the book and the address that opens the hero again — the book's own or a hero's code. The shelf
   shows «Мои герои» above the books; an entry is removed by its own button.
4. **The code is larger where the page has the room**: 200 px beside its words, up to 260 px
   where the page is one column; «Показать крупно» stays.

## Consequences

- A card of an older version sends no device: the book counts it as one unnamed device, so an old
  and a new phone on one hero are still told apart, two old ones are not.
- «Мои герои» is part of the device's state and of the state file, as every key of the table's.
- A deploy needs the relay's `hub.ts` (with Stage 1550's change).
