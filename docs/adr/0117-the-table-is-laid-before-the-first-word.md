# 0117. The table is laid before the first word: the heroes' cards on the TV

- Status: **Proposed** 2026-12-23. The owner asked that it be plain how to use and lead everything
  (`reviews/OWNER_GRIMOIRE_2026-12-23.json`, the last of his words there); every detail below is the
  session's and stays the owner's to overrule.
- Amends: ADR 0092 (a TV on another device), ADR 0093 (an evening is begun and ended), ADR 0097 (whose
  phone holds a hero).
- Context: before an evening four players come to the master's book one after another, each for a code
  on the own hero's page. The TV shows a cover and does not say that a phone is needed.

## Decision

1. **One more view of the table**, `{ kind: 'seats', heroes, ready }`: who plays and whose phone is
   here, by the heroes' keys. Everyone at the table sees both anyway. It carries no code and no room.
2. **The screen makes the codes itself.** A card not taken shows the address of its hero with the
   table's room, taken from the device's own store or, on another device, from the address the screen
   was opened with. A hero of a book shipped with the site is addressed by name, so the code is small
   enough for a sofa; one the table renamed, raised or gave another class, or a book from a file,
   keeps the long code with the whole sheet.
3. **A card turns over when its phone is heard** (ADR 0097): portrait up, «за столом». The book looks
   every 1.2 seconds and sends the view again when the list has changed.
4. **It begins no evening.** Like the cover it is not written into the chronicle.
5. **Another reader is safe.** The far screen reads the keys as short words and nothing else; the
   present TV shows the cover for this view, and one deployed before it drops the message and keeps
   what it shows.

## Consequences

- The relay is not touched: the view travels as any other screen (`POST …/screen`).
- With the native shells and in a browser without the relay no phone is heard: the cards stay with
  their codes up.
