# 0098. A book's groups of players: a group is the book under another name

- Status: **Accepted** 2026-12-02 by the owner's «приступай к следующему этапу»
  (`reviews/OWNER_TABLE_BETWEEN_EVENINGS_2026-12-02.json`, finding 13 of the second readiness
  pass); every detail below is the session's (S) and stays the owner's to overrule.
- Amends: ADR 0077 (the relay's rooms and the `campaign` of an envelope), ADR 0094 (the device's
  copies of the state), plan §8.3 (what the table keeps).
- Context: a device kept one table for a book. A DM who leads the same book for two companies —
  the family on Saturday, friends on Thursday — or wants to play it again from the first page had
  one journal, one open page, one set of heroes' names and hit points and one room on the relay:
  the second company wrote over the first, and both companies' phones listened to one room.

## Decision

1. **A group is a campaign id.** The book's first group is the book's own id (`lighthouse`),
   exactly as every device has kept it; a later group is `<book>.<n>`, `n` from 1 to 99
   (`lighthouse.2`). A book's id never holds a dot (`[a-z0-9-]`), so a group's name cannot be
   mistaken for a book. `apps/table/src/groups.ts` is the one place that reads the name
   (`bookOf`, `groupOf`, `inGroup`).
2. **Nothing else learns of groups.** `openBook('<book>.<n>')` opens the book's pack and hands it
   back with the group's name as `campaign.id`. Every key of the table's state, the TV's state,
   the relay's room and every envelope's `campaign` already carry that id, so a group's table,
   screen and phones are apart by themselves. Only what reads the pack asks for the book:
   the library, the binding's `data-campaign`, keeping a book for play without a network, and the
   word to LTW DM's TV window (which knows books; the screen follows the state).
3. **Addresses carry the group**: `#dm-<book>.<n>`, `#tv-<book>.<n>`, `#player-<book>.<n>[-<hero>]`,
   `#print-<book>.<n>`. A hero's code is the pack's and names the book only, so its address takes
   the group as a fourth part after the level and the name (`#hero-<code>.<level>.<name>.<n>`,
   empty parts left empty). A phone needs nothing but the address.
4. **The device lists a book's groups** (`groups:<book>`: number, the DM's name, when made, and
   which one the DM's book was last opened for). The shelf's buttons open that last one, and
   «Группы игроков» on a book's tile opens the list: when each last played (from its journal),
   «Открыть книгу», «Назвать», «Начать для новой группы» (at most twelve) and «Убрать».
5. **Taking a group off is asked twice and leaves a copy.** It removes the keys that have the
   group's id as a whole part between colons, after the device takes a copy of the whole state
   (ADR 0094, reason «перед удалением группы»). A book's last group cannot be removed; a removed
   group's number is not given again while a later one exists.
6. **The DM's book says which group it is open for** once the book has more than one: in the
   running head, on the title page and in the tab's title.

## Consequences

- A device that never begins a second group sees one new quiet button on a book's tile and
  nothing else; its keys, codes and rooms are unchanged.
- A code printed or shown for one group opens that group's card: the DM hands each company the
  codes from its own book. A card opened for one group and the same hero of another are two cards
  on a phone («Мои герои» lists both).
- The state file and the device's copies hold every group, being every key of the table's.
- The relay is unchanged: it checks a campaign's length only.
- The native shells' own reading of a scanned address (`Origins`) already refuses a code with a
  room, a name or now a group after it — it knows `hero-<code>[.<level>]` only. That gap is older
  than this decision (ADR 0077) and stays for the native apps' next stage.

## Alternatives considered

- **Swapping a book's keys in and out of a parked blob** when the DM changes group: no id
  changes, but the phones and the TV of two groups would share the room and the keys, a switch
  could fail half-way on a full storage, and two tabs could not hold two groups.
- **A group as a field beside the campaign id** in every key and envelope: about a hundred and
  fifty places to change, each a chance to miss one.
