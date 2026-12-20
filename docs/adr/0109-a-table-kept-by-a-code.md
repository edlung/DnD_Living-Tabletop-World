# 0109. A table kept by a code on the site's server

- Status: **Accepted** 2026-12-03 by the owner's «3–7» (`reviews/OWNER_TABLE_MORE_STAGES_2026-12-03.json`,
  item 3). Every detail below is the session's and stays the owner's to overrule.
- Amends: ADR 0077 (the relay was stateless), ADR 0094 (keeping the table on the device).
- Context: the table lives on one device. A cleared browser or a lost tablet loses it unless the
  DM saved a file; another device cannot pick the table up without a file carried to it.

## Decision

1. **The table is put on the relay under a code.** The shelf's «Стол на сервере» puts the same
   entries the state file carries; the first time it makes a code of sixteen signs nobody misreads
   (about 77 bits), kept on the device with the table, and every later press replaces the table
   under the same code.
2. **Encrypted on the device.** AES-GCM with a key from SHA-256 of the code; the relay keeps the
   ciphertext under an id from another SHA-256 of the code. Without the code the server's file can
   be neither read nor found.
3. **Taken back by the code** on any device: «Вернуть стол по коду» finds it, says how many entries
   and from which day, and replaces the table only on «Загрузить», with the table as it was kept
   among the device's copies (ADR 0094). The code comes with the table, so that device keeps it.
4. **The relay's store** (`apps/relay/src/tables.ts`): on only when the relay is given a folder
   (`RELAY_TABLES`); one file a table, at most 2 MB, written aside and renamed; a table not put again
   for 180 days dropped; 2000 tables at most; 30 puts an hour from an address; a put only from the
   site's origin.
5. **Saved by itself at an evening's end** (offline Stage 1740): a table that has a code is put on
   the server again when the DM ends the evening, and the book says so in a notice; the save card
   says the code and when the last copy was made, or, with no code yet, where to make one. A table
   without a code is offered the file, as before.

## Consequences

- The relay is no longer stateless: it holds ciphertext on the VPS in `/opt/ltw-relay/tables`.
- A lost code is a lost table on the server; the file and the device's copies stay the other ways.
- Without the internet the block says nothing and the file is the way, as before.
