# Offline Stage 1500 — the TV on another device: completion report

Authority: `reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`, work order
`work-orders/OFFLINE_1500.md`, ADR 0092. Branch `claude/offline-1500-tv-elsewhere`, stacked on
Stage 1490 (PR 159). The last stage of the list of weak places.

## What changed

- **The relay** (`apps/relay/src/hub.ts`, `server.ts`): `tvOf(room)`, `GET …/tv`, `POST …/screen`
  with `readScreen` (the envelope; 16 KiB).
- **The book** (`dm/tv-remote.ts`, `dm/monitor.ts`, `link.ts` `sendFar`): the menu's new line, the
  slip, the sending while on.
- **What travels** (`remote/screen.ts`): `forRemote` takes a fight's log and numbers off;
  `readScreenState` and `readScreenRoll` read every field anew on the far screen — a picture
  outside this site's `packs/` is dropped, a state with real hit points is refused.
- **The far screen** (`main.ts`, `remote/relay.ts` `listenScreen`, `link.ts` `fromFar`): the TV
  route with a room listens and shows what it hears.
- `remote/message.ts`: the roll result's check is `readRollResult`, shared by the card's roll and
  the screen's.

## Checks

- Unit tests `remote/screen.test.ts` (what is sent and read, what is refused) and the relay's
  `server.test.ts` (the screens' side; a screen is not a book).
- Journey `tests/table/far-tv.spec.ts` on Chromium and iPad WebKit: a second browser context with
  nothing shared opens the address; the count goes from none to one; the screen goes dark and back
  to the cover; a fight's figures stand there with no number.
- The full validation of the stack of Stages 1450–1500 — see below.

## The whole stack (Stages 1450–1500)

`pnpm run validate` on this branch, which holds all six stages: format, lint, typecheck, context
budget (321 files, none over the target), 360 unit tests, build, 126 journeys on Chromium and iPad
WebKit (8 skipped: they need a service worker's cache, which Playwright's WebKit lacks).

Layout audit of this stage: the TV's menu and the slip at 1180, 766 and 390 — no finding of the
slip's.

On the library build of this branch (53 books, 536 MB; every book says its age): the printed hero
sheets of every book at its largest party, at the book's own level and at the 20th — 784 sheets,
the tallest 970 of 1047 px, none over a page. This closes what Stage 1470's report left unmeasured
(before the spells the tallest was 1044).

## Not verified

- A real smart TV's browser (whether it runs the client and its 3D dice at all), a real second
  device over the live relay, a home network's latency.

## Known limits

- The count of screens in the slip follows the book's next word: up to 15 seconds late.
- A book added from a file cannot be shown on another device.

## After the deploy (2026-12-02)

On the owner's «Да, слить и выложить»: PRs 155–160 merged in order, each retargeted to main after
the one below it (main `2a368d8f`; all six had CI green). The library build of that tree went to
`/opt/ltw-table/releases/2a368d8f` (`current`; `7cbcf9f9` and older kept), and the relay got the new
`hub.ts` and `server.ts` (the old ones in `/opt/ltw-relay/src.bak-20261202-table-tv`). Checked on
https://ltw.vardahei.tech: the page serves the new build, the relay is healthy and answers the new
`table` and `screen` routes, the index has 53 books with their ages, and 31 journeys passed against
the live site — the six stages' new ones (the age on the shelf, mending a fight, spells, «Как
играть», a hero's name and the DM's level, a TV on another device through the real relay) with the
fight, the phone's link, the heroes' copies, levels, the subclass and print. One journey could not
run as written — it expects the small build's shelf of one book — and was checked by hand against
the live shelf of 53: the three books for 8+, twenty for 12 and younger, «moon-pearl» among the
light ones, a book removed by two presses, a state file loaded after the question. Not checked:
phones, a smart TV and Safari at a real table.
