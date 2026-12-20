# Offline Stage 1440 — the evening holds: completion report

Authority: the owner's «Да, делай 1, 2, 3, 10» of 2026-12-02
(`reviews/OWNER_TABLE_EVENING_HOLDS_2026-12-02.json`), work order `work-orders/OFFLINE_1440.md`,
ADR 0088. Branch `claude/offline-1440-evening-holds` from main `fd3ed9db`.

## Before it: the check the owner asked for

The full validation of main was green, and the table was walked live: after one open the DM's book
and a hero's card reload from the cache with the server stopped, and with the relay stopped the card
says «называйте результаты вслух». Ten weak places were found (the owner's record lists them). This
stage closes four; the other six are below under «Not in this stage».

## What changed

- **A book that does not open says why** (weak place 1; reproduced before the fix: a library book
  that was not kept stood on «Открываем книгу…» for ever with no network, and on the site 52 of 53
  books are kept only by a press). `packs/library.ts` throws `BookAway` when a shipped book's file
  cannot be fetched; `main.ts` shows the reason, what to do and «К полке» (a player is told that a
  hero's QR code opens without the book). Without a network the shelf marks each book that was not
  kept and repaints when the network comes or goes. A shipped book the DM opens with a network is
  kept in the background (`keepOpened`).
- **Hit points by the DM's hand** (weak place 2). A hero whose phone never spoke or is silent for
  90 seconds gets «Вести хиты здесь» on its slip: damage, healing, temporary hit points; the table
  hears «получает N урона» without the numbers; a hero at 0 keeps its turns and gets up when healed.
  The numbers go from fight to fight of the book (`herohp:<book>`); a phone's status takes them back.
- **The book keeps the heroes** (weak place 3, ADR 0088). The card sends its state to the book 2
  seconds after the player's last change and when the link comes back; the book keeps
  `herocopy:<book>:<hero>` (in the state file) and gives it back to a card with nothing or an older
  state; the newer wins. The hero's page in the book says what it holds, with «Забыть копию». The
  card's foot says where the hero is kept; in Safari on an iPhone or iPad a note under the header
  says what brings the hero back. The relay: `POST …/kept`, `POST …/restore` (16 KiB, the envelope
  checked, nothing stored). Every field of a state is read anew on both sides; a time more than a
  day ahead of the reader's clock is refused.
- **The fight's slip on a narrow screen** (weak place 10). `dm/fight-view.ts` draws the sheet again:
  a press on a figure, a face or a tool brings the slip into view; a press in the slip no longer
  throws the sheet back to the top (it did, after every key of the keypad); the next turn goes back
  to the map.
- Docs: ADR 0088, `ARCHITECTURE_INVARIANTS.md` 6 and 7, work order, `apps/table/AGENTS.md`,
  `apps/relay/AGENTS.md`, `docs/AI_CONTEXT_MAP.md`, `docs/PROJECT_WORKFLOW.md`,
  `docs/OFFLINE_EVENING_RU.md`.

## Checks

- `pnpm run validate`: format, lint, typecheck, context budget (298 files, none over the target),
  unit tests 339 (new: the fight's hand-kept hit points, the copy's reading and the newer-wins rule,
  the relay's two routes), build, journeys on Chromium and iPad WebKit — 104 passed, 8 skipped (the
  6 as before and 2 new ones that need a service worker's cache, which Playwright's WebKit lacks).
- New journeys: `tests/table/holds.spec.ts` (a book away with the network off, the shelf's mark, a
  book kept by opening it, hit points by hand from one fight to the next, the slip at 766×799) and
  `tests/table/hero-copy.spec.ts` (a phone's state reaches the book; a second phone with nothing
  gets it back; «Забыть копию»).
- Layout audit (`ui-layout-audit`) of the new screens: the book-away screen at 1440, 766, 390 and
  320 — clean; the shelf's mark at 1440, 766, 390; the slip with the take-over and with kept hit
  points at 1180, 1024, 766, 390; the card's note and foot at 390 and 320; the hero's page with a
  copy at 1440, 1180, 766, 390. No finding in what this stage added. Findings in parts it did not
  touch were left: the bookmarks' stacked icons 3–5 px off centre, the TV miniature's label 3 px
  out of its box, small type on the card, and at 320×640 the hero's name under the dice bar on the
  first screen while the Safari note is open.
- Own adversarial pass: a copy with a time far ahead would outrank every later change — refused
  beyond a day; two phones with one hero follow each other (the last change wins); a phone whose
  clock is behind still makes its change the newest (the time never goes back); the DM's conditions
  on a card are never copied or overwritten.

## Not verified

- Real devices: Safari's seven-day clearing itself, an iPhone and an Android phone at a real table,
  the live relay with the new routes (they are deployed with the client).
- The native apps have no relay: there only the hit points by hand and the card's line apply.

## Known limits

- With no network nothing is copied to the book; the card says the hero is kept only on the device.
- A hero kept by the DM's hand has no rest button: after a rest the DM heals it («Лечение», 99).
- A phone whose clock is more than a day ahead is not copied, though its card says it is.

## Not in this stage (the other weak places of the check)

4. Casters: three spells in the whole library, no cantrips or attack spells; in the ten noir books
   clerics and wizards have none. 5. No way in for newcomers, no adventure shorter than six
   evenings, no party of two; the three books for ages 8+ are the longest. 6. The age rating is not
   on the shelf (20 of 53 books are 18+ or 21+). 7. No undo in a fight; some presses act without
   asking. 8. Only ready heroes of four classes; a player can raise the level alone. 9. The TV is
   only a second window of the same browser.

## After the deploy (2026-12-02)

On the owner's «Да, слить и выложить»: PR 153 merged as main `7cbcf9f9` after CI's four checks
passed; the library build of that tree (53 books, 536 MB) went to
`/opt/ltw-table/releases/7cbcf9f9` (`current`; `fd3ed9db` and older kept), and the relay got the new
`hub.ts` and `server.ts` (the old ones in `/opt/ltw-relay/src.bak-20261202-kept`). Checked on
https://ltw.vardahei.tech: the page serves the new build, the relay is healthy and answers the new
`kept` route, and 19 journeys passed against the live site — the two new files
(`holds.spec.ts`, `hero-copy.spec.ts`, the copy going through the real relay) and the fight, the
phone's link, the card's comfort and belongings. Before the deploy the same run failed only on the
new copy journey, as it should. Not checked: phones and Safari at a real table.
