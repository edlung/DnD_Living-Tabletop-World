# 0107. A class chosen at the table

- Status: **Accepted** 2026-12-03 by the owner's «3–7» (`reviews/OWNER_TABLE_MORE_STAGES_2026-12-03.json`,
  item 4). Every detail below is the session's and stays the owner's to overrule.
- Amends: ADR 0102 (a hero's build), ADR 0105 (a new class).
- Context: a book gives a new class one spare hero, so after Stages 1632–1639 nine books have a
  Bard and six a Druid. A player who wants a class the book did not give had no way to get it.

## Decision

1. **The builds live in the client** (`apps/table/src/builds/`, moved from `scripts/table-packs/`):
   the pack's builder and the table use the same `BUILDS`, `CLASS` and `sheetWith`.
2. **The DM gives a hero any of the twelve classes** on the hero's page («Класс»): the build of
   that class the hero's description calls for most, laid over the pack's sheet — class, saving
   throws, hit points, armour and shield, skills, weapons, and where the book's own heroes cast,
   the class's spells and slots. The book's own class takes the choice off. The hero's name,
   portrait, description and things stay; the pack's armour words leave the things.
3. **Kept on the DM's device** (`heroclass:<book>:<hero>`, in the table's state), applied in
   `atTable` before the level, so the page, «Кто играет», the fight and the printed sheet follow.
4. **A player's phone gets it in the hero's QR code**: the build's id after the group
   (`.<level>.<name>.<group>.<build>`), `_n` after it in a book without magic. The phone lays the
   build over the code's sheet the same way.
5. **An open phone hears it** (offline Stage 1730): with the table's word (ADR 0091) the book tells
   the cards the heroes' classes over the relay's `tell` — one message for the table (kind
   `class`: each hero the DM chose for, its build or null, and the book's magic), and none while
   the DM has chosen nothing, since the relay counts a home's posts a minute. The card keeps it (`heardclass:`), says «Мастер дал герою класс: …» once and is
   drawn again with it; opened again by its code it takes what the book told over what the code
   was shown with. On the DM's own device the DM's choice wins.

## Consequences

- A book's fights were counted for the heroes it wrote; a class changed at the table changes the
  party's strength a little, which the count does not see.
- A weapon or a spell no hero of the book has comes without a picture.
