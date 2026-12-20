# Offline Stage 1590 — handing the heroes out: completion report

Authority: `reviews/OWNER_TABLE_AT_THE_TABLE_2026-12-02.json`, work order
`work-orders/OFFLINE_1590.md`, ADR 0097. Branch `claude/offline-1590-handing-heroes-out` on
`claude/offline-1580-rest-area-saves`. The last of the stack of Stages 1550–1590: this report
holds the stack's validation and layout audit.

## What changed

- **A status says its device** (`remote/status.ts`, `player/device.ts`, relay `readStatus`): ten
  random hex characters made once on a device; the relay passes the word when well-formed.
- **Whose phone is there** (`dm/phones.ts`): `seatOf` counts the devices heard for a hero in 75
  seconds; a hero's page says «Телефон игрока не на связи», «на связи» or «Героя открыли два
  телефона», kept fresh every 5 seconds. Two phones on one hero: a notice to the DM once, the word
  `twice` to that hero's cards up to four times four seconds apart (a phone that has just opened
  is not listening yet), and on a card «Этого героя открыл ещё один телефон…» once a minute at
  most.
- **«Мои герои»** (`my-heroes.ts`, `main.ts`, `shelf.ts`): a device remembers the heroes it opened
  — the newest eight, each with the address that opens it — and the shelf lists them above the
  books, each with a button to take it off the list.
- **A larger code**: 200 px beside its words on a hero's page, up to 260 px where the page is one
  column.

## Checks

- Unit tests: the relay passes a well-formed device and drops others (`hub.test.ts`);
  `remote/status.test.ts` (the word read, made once and kept); `my-heroes.test.ts` (the newest
  first and once, the newest eight, no address it could not open).
- Journey `tests/table/seats.spec.ts` (Chromium and iPad WebKit, the relay running): a hero's page
  goes from «не на связи» to «на связи» to «Героя открыли два телефона» as one phone and then a
  second open the hero; the DM's notice names the hero; both phones say it; the code is at least
  200 px. «Мои герои»: none on a new device, two heroes after two cards, the last opened first, an
  entry opens its card, an entry removed stays removed through a reload.
- **The stack's validation** (`pnpm run validate` on this branch, 2026-12-02): format, lint,
  types, the context budget (361 files, none over the target), 405 unit tests in 46 files, the
  build, 155 journeys passed and 9 skipped by their own engine rules (Chromium and iPad WebKit).
- **The stack's layout audit** (`ui-layout-audit`, a temporary spec, removed): the book at
  766 × 799, 1440 × 900 and 1024 × 768 — a hero's page, the slips «Передать игроку», «Попросить
  бросок» and «Объявить отдых», a check with its ask, the fight's tools and «По области» in both
  steps; a phone at 390 × 844, 375 × 812 and 320 × 640 — the card's top, a gift's notice, «От
  мастера», «Ваш ход!», the abilities' panel, the shelf. Found and fixed: the fight's five tools
  wrapped into a third row below 1280 px (now three and two); «По области» scrolled its list out
  of view above the keypad (now two steps, the list in two columns, no scroll at 1024 × 768); five
  jumps did not fit a 375 px phone (tightened); «Телосложение» cut in the abilities' panel
  (measured columns, two columns at 350 px and narrower). Left as they were: the dice tray lying
  over a heading the page scrolls under it, a notice over the fight's title for its six seconds,
  the keypad's own layout, and the older shell's findings (the bookmarks' icons, the TV
  miniature's figures, labels under 12 px). Screens looked at: the fight with «По области» at
  1024, «Передать игроку» at 766, the heroes' spread at 1440, the card with «Ваш ход!» and with a
  gift's notice at 390, the shelf with «Мои герои» at 390.

## Not verified

- Two real phones reading one code; a phone's camera on the 200 px code.
- The hum, real Safari on an iPhone for the new head of the card (Playwright's WebKit only).
- An evening at a real table — as before.

## Limits

- The book warns of two phones on one hero and locks nobody out.
- A card of an older version sends no device; two such phones on one hero are not told apart.
- Everything of Stages 1550, 1570, 1580's rest and 1590's seats needs the internet; the apps have
  no relay.
