# Offline Stage 1620 — older TVs and iOS 15: completion report

Authority: `reviews/OWNER_TABLE_OLDER_SCREENS_2026-12-02.json`, work order
`work-orders/OFFLINE_1620.md`, ADR 0100. Branch `claude/offline-1620-older-screens` on
`claude/offline-1610-evening-for-players`. The last stage of queue 2.

## What was found

Measured on the built client before any change:

- **Safari before 16.4 loaded nothing** — every screen blank, the player's card too: three
  regular expressions with lookbehind in `dm/cards.ts` are a syntax error there. This is worse
  than finding 16 said, and reaches iOS 16.0–16.3 as well as iOS 15.
- A hero's code could not be read there, nor in Chromium before 103 (`DecompressionStream`).
- 156 `color-mix()`, 112 container units, six `dvh`/`svh`, one `:has()`, one media query written
  as a range (added in Stage 1600), and `AbortSignal.timeout` in every send to the relay.

## What changed

- **The floor is stated** (ADR 0100): a card, the picker, the shelf and the TV open in Safari 15.4
  and Chromium 94; the DM's book is led on a current browser.
- **Scripts**: the build's target is `chrome94` + `safari15.4`; the DM's text is marked without
  lookbehind (`dm/cards.ts`, held to the old marking by a test); a hero's code falls back to the
  page's own raw-DEFLATE decoder (`player/inflate.ts`); a send to the relay gives up by a timer
  where `AbortSignal.timeout` is missing (`remote/relay.ts`).
- **Styles** (`scripts/table-floor/css-floor.ts`, a PostCSS plugin of the client's build): each
  declaration with `color-mix()`, a container unit or `dvh` gets a value the floor reads, and is
  itself kept inside `@supports` after its rule — 264 declarations, 198 blocks. A property mixed
  with `transparent` becomes exactly that colour through its twin (`--accent-rgb`, 38 twins; the
  page sets the accent's). `:has()` became a class; the range became `max-width`.
- **A check on every build**: `pnpm run table:floor` (in `validate` and in CI's table job) fails
  on a modern value outside `@supports`, a range in a media query, `:has()`, a lookbehind, a class
  static block, an array method newer than the floor, or an unguarded new call in `dist`.
- `postcss` 8.5.32 (already in the lockfile through Vite) is now the root's own dev dependency.

## Checks

- `pnpm run validate` on the branch: format, lint, types, context budget (381 files, none over
  target), 450 unit tests, the build, the floor (4 built files, nothing under it), 175 journeys
  passed and 9 skipped (Chromium and iPad WebKit).
- New unit tests: `scripts/table-floor/css-floor.test.ts` (15: colours read, each kind of mix,
  twins, the plugin's output, and the client's own stylesheets leaving nothing bare),
  `scripts/table-floor/check.test.ts` (5), `apps/table/src/player/inflate.test.ts` (3, against
  zlib at every level, fixed codes, stored blocks, damaged streams),
  `apps/table/src/dm/cards.test.ts` (2, the new marking equal to the old on eight samples).
- New journey `tests/table/floor.spec.ts` (3 × 2 browsers): a new browser made to forget the
  `@supports` blocks, `DecompressionStream` and `AbortSignal.timeout`. On the card nothing
  vanishes, no type changes size and at most a few edges differ; on the TV nothing differs and the
  title keeps its size; a phone opens a hero's code and its status reaches the DM's book.
- By eye, the same emulation: the card, the picker, the shelf and the TV's cover before and
  after. The card differs in the shield's gradient behind the armour class; the TV not at all.

## Not checked

- **No real old engine.** No Safari 15 or Chromium 94 is on this machine, and none was downloaded.
  The emulation takes away what the vendor tables say is missing; an engine can differ in ways
  the tables do not list. A real iPhone on iOS 15 and a real TV's browser remain to be tried.
- The 3D dice on a TV's own browser (WebGL speed), and sound there.
- The native apps: not touched and not built.

## Limits

- Below the floor — iOS 14, a TV of 2022 or older — nothing is promised.
- The DM's book on the floor: it opens, but the fight sheet and the TV in its corner are sized
  by the window, not their boxes.
- Not merged, not deployed.
