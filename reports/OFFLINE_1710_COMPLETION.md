# Offline Stage 1710 — the table kept by a code: completion report

Authority: `reviews/OWNER_TABLE_MORE_STAGES_2026-12-03.json` (item 3), work order
`work-orders/OFFLINE_1710.md`, ADR 0109. Branch `claude/offline-1710-table-by-code` on
`claude/offline-1700-class-journeys`.

## What changed

- **The relay keeps tables' ciphertext** (`apps/relay/src/tables.ts`, routes in `server.ts`):
  `PUT` and `GET /relay/v1/tables/<id>`, on only with `RELAY_TABLES`; one file a table, at most
  2 MB, written aside and renamed; dropped after 180 days unput; 2000 at most; 30 puts an hour
  from an address; a put only from the site's origin. `deploy/compose.yaml` mounts `./tables`.
- **On the device** (`apps/table/src/remote/table-code.ts`): a code of sixteen signs without
  0/O, 1/I/L, U/V; the table sealed with AES-GCM under a key from the code, put under an id from
  another hash of it; taken back and opened only with the code.
- **On the shelf, «Стол на сервере»** (`remote/shelf-code.ts`): «Сохранить стол на сервере» says
  the code to write down; «Вернуть стол по коду» finds the table, says its entries and day, and
  loads it only on «Загрузить», the former table kept among the copies.

## Checks

- Format, lint, types, unit tests on the branch; the full validation on the stack's top.
- New unit tests: `apps/relay/src/tables.test.ts` (4: the sealed shape, put/replace/get, the
  hourly limit and fullness, the sweep), `apps/relay/src/server-tables.test.ts` (3, over a real
  socket: put and get, refused origins, shapes, ids and methods, off without a folder),
  `apps/table/src/remote/table-code.test.ts` (3: codes, ids, sealing that only the code opens).
- New journey `tests/table/table-code.spec.ts` (both browsers): a table at level 4 put under a
  code on one device, a wrong code refused on another, the right one typed in small letters,
  loaded, the book at level 4 there, and the code kept on that device. The journeys' relay keeps
  its tables in `test-results/relay-tables`.
- The block looked at in a browser at 766, 390, 320 and 1440 px, dark and light: no finding.

## Not checked

- On the VPS: the deployment makes the folder (`/opt/ltw-relay/tables`, owned by uid 1000 for the
  container's `node` user) and puts `RELAY_TABLES` and the mount in its compose file.

## Limits

- A lost code cannot be found again: the server cannot read what it keeps.
- Not merged, not deployed.
