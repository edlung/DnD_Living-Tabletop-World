# 0089. Mending a fight: the DM's steps can be taken back

- Status: **Accepted** 2026-12-02 by the owner's «продолжаем работать над списком "Что мешает
  игре"» (`reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`); every detail below is the session's
  (S) and stays the owner's to overrule.
- Amends: ADR 0078 (the fight at the table) §1 (initiative is rolled by the book) and §6 (the end).
- Context: a wrong number, a turn passed too early or a figure taken out could only be answered by
  the opposite entry, and some could not be answered at all (a hero taken out could not come back;
  the book's initiative could not be changed at a table that rolls real dice).

## Decision

1. **«Отменить» goes back one step of the DM's**, up to forty: a damage or healing, a condition, a
   turn, a figure moved, joined or taken out, an attack's outcome. The steps are kept while the
   book is open (a reload starts with nothing to undo) and forgotten when the fight starts anew.
2. **A player's numbers are never undone.** A step back keeps what the phones have said since: a
   hero's hit points and death saves are the player's. Hit points the DM keeps by hand (ADR 0088)
   are the DM's and go back with the step.
3. **The log goes back with the step** — an undone hit is not in the summary — and the slip says
   once what was undone, in the log's own words.
4. **Initiative can be typed** on a figure's slip; the order follows, a tie keeps the order the
   figures had, and the turn stays with the figure that has it.
5. **A hero taken out can join again** from «Добавить», with its initiative rolled anew (and typed
   over if the table wants). **An ending can be taken back** from the summary: «Вернуться в бой».
6. **The shelf asks first**: a book is removed by a second press within five seconds; a state file
   is read, its count and date shown, and written only on «Загрузить».

## Consequences

- No undo on the player's card: its numbers are corrected by the opposite entry, as before.
- An undo after a reload is not possible; the log still shows what happened.
