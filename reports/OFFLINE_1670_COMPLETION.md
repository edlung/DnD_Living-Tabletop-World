# Offline Stage 1670 — the check of a device: completion report

Authority: `reviews/OWNER_TABLE_DIARY_CHECK_2026-12-03.json` («Делай 1 и 2»), work order
`work-orders/OFFLINE_1670.md`, ADR 0106 (§5–6). Branch `claude/offline-1670-device-check` on
`claude/offline-1660-evening-log`.

## What changed

- **«Проверка устройства»** (`#check`, `apps/table/src/check/`): the page tries what the table
  uses on this device — the browser's version against the floor (Safari 15.4, Chrome 94), the
  page's memory written and read back, the offline worker, the relay's answer, WebGL 2 for the
  dice, the screen kept awake, sound, full screen, the channel to a TV window on the same device,
  the books' database, the space the browser gives (the 53 books need about 700 MB), the new
  styles the DM's book is drawn with, the screen and the way of pointing.
- **Three verdicts**: the DM's book, the TV and a player's card each «Годится», «Годится с
  оговорками» or «Не годится», by the probes that screen needs. Each thing is said in a line of
  what it means at the table, its mark a sign and a word («да», «с оговоркой», «нет»).
- **The result goes to the diary** as one line (`dm:ok tv:weak player:ok; relay:weak`), and the
  page saves the diary to a file, so a phone that never opens the shelf can send both.
- **Ways in**: the shelf's «Проверить это устройство», a card's «Как играть» → «Проверьте
  телефон», and on a TV the table's address with `#check`. The evening's guide says so.

## Checks

- `pnpm run validate` on this branch (with Stage 1660 under it): format, lint, types, context
  budget (428 files, none over target), 539 unit tests, the build, the floor, 211 journeys passed
  and 9 skipped (Chromium and iPad WebKit). Its first run failed three journeys of the copies of
  the table, twice each: Stage 1660's diary borrowed the copies' class; mended in Stage 1660.
- New unit tests `check/verdict.test.ts` (4): the browser and its version from its own words
  (Safari, an iPhone's Chrome, a Mac's Safari, a Sony TV's Chromium, Samsung Internet, Firefox);
  the floor; each screen's verdict and the diary's line; sizes in words.
- New journeys `tests/table/check.spec.ts` (3, both browsers): the shelf leads to the check, three
  verdicts and the probes in words, the relay answering, the report in the saved diary, back to
  the shelf; a card's «Как играть» leads to it; an iPhone of iOS 15.2 is told that all three
  screens will not do, and why.
- The page looked at in a browser at 766, 390, 320 and 1440 px, dark and light, with the relay
  and without it: the layout audit finds no error. The background no longer repeats down a long
  page, and a size no longer breaks between its number and «МБ».

## Not checked

- **On a real TV and on the family's phones** — the very thing the page is for. On a laptop every
  probe says yes; what a TV's browser answers is known only when it is opened there.
- A browser that claims a thing and does it badly (a slow WebGL, a wake lock it lets go) passes.

## Limits

- The version is held to the floor by the browser's own words; a browser that hides them is
  «не узнан» and judged by what it does.
- Not merged, not deployed.
