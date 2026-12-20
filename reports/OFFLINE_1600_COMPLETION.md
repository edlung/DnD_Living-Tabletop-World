# Offline Stage 1600 — several groups of players for one book: completion report

Authority: `reviews/OWNER_TABLE_BETWEEN_EVENINGS_2026-12-02.json`, work order
`work-orders/OFFLINE_1600.md`, ADR 0098. Branch `claude/offline-1600-groups` from main fb2fdd63
(queue 1 merged as PRs 167–171, not deployed).

## What changed

- **A group is the book under another name** (`apps/table/src/groups.ts`): the first group is the
  book's own id, a later one `<book>.<n>`. `openBook` opens the pack and hands it back with that
  name as `campaign.id`, so each group's keys, TV state, room on the relay and envelopes are its
  own without another line knowing of groups. The pack's own id is asked for in four places only:
  the library, the binding's `data-campaign`, keeping a book for play without a network, and the
  word to LTW DM's TV window.
- **Addresses**: `#dm-`, `#tv-`, `#player-` and `#print-<book>.<n>` (`main.ts` `route`); a hero's
  code address takes the group as its fourth part (`dm/atlas.ts` `heroLink`, read in `main.ts`).
- **The shelf** (`shelf-groups.ts`, `styles/groups.css`): a book's buttons open the group the DM's
  book was last opened for; «Группы игроков» (or «Группа: <name>» once there are several) opens a
  window with the book's groups — when each last played, «Открыть книгу», «Назвать», «Убрать»
  (asked twice; the device's copy of the state is taken first, reason «перед удалением группы»)
  and «Начать для новой группы» (at most twelve). A book's last group cannot be removed.
- **The DM's book** says which group it is open for once the book has more than one: the running
  head, the title page and the tab's title (`data.ts` `groupWords`).
- **A fault found on the way**: the shelf's `change` handler, written for its two file pickers,
  emptied every input that changed — the new group's name was lost on Enter. It now takes file
  inputs only.
- `docs/OFFLINE_EVENING_RU.md` tells the DM of groups (step 7).

## Checks

- `pnpm run validate` on the branch: format, lint, types, context budget (366 files, none over
  target), 417 unit tests, the build, 161 journeys passed and 9 skipped (Chromium and iPad WebKit).
- New unit tests `apps/table/src/groups.test.ts` (12): a group's name read both ways and nothing
  else taken for one; the list, the group the shelf opens, naming, the limit, a damaged list; the
  keys of a group found by whole parts; removal leaving the other groups, the book's last group
  and a removed number.
- New journey `tests/table/groups.spec.ts` (3 × 2 browsers): a second group begins at the first
  page while the first group's evening goes on; its hero's code carries the group and its own
  room, and a phone that opens the code is heard by that group's book over the relay; a group is
  named; removal asks twice, removes the group's keys and leaves a copy on the shelf; a group's
  address opens its TV, picker and card, and lists no group on the shelf.
- Layout: the `ui-layout-audit` script and screenshots at 766 × 799, 1440, 768, 390, 320 and
  2560 px for the window (one group, three groups with a 40-character name, a rename open and a
  removal armed), the shelf's tile and the DM's title page. No finding in what the stage added;
  the heading and «Закрыть» were made to stay in sight on a short screen, and the tile's button
  took another icon than «Экран игрока» beside it.

## Not checked

- A real evening with two companies, real phones reading a group's code with a camera, a real TV.
- LTW DM and LTW Player (the native shells): no native code changed and none was built. Their
  own check of a scanned address accepts `hero-<code>[.<level>]` only, so a code with a room, a
  name or a group is refused there — a gap older than this stage (ADR 0098, Consequences).
- Storage limits with many groups: every group's journal and fights share the browser's 5 MB.

## Limits

- A group begins with the book's own heroes and level; nothing is copied from another group.
- A phone that opens a hero from its own shelf, not from the DM's code, has no group and no room:
  it is a card on its own, as before.
- Not merged, not deployed. The VPS is on release 8d9c90eb; the next deploy carries queue 1 too
  and needs the relay's `hub.ts` and `server.ts`.
