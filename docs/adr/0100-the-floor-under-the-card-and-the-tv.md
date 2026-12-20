# 0100. The floor under the card and the TV: which old browsers open them, and how the build keeps it

- Status: **Accepted** 2026-12-02 by the owner's «следующий этап?» after Stages 1600 and 1610
  (`reviews/OWNER_TABLE_OLDER_SCREENS_2026-12-02.json`, finding 16 of the second readiness pass);
  every detail below is the session's (S) and stays the owner's to overrule.
- Amends: ADR 0077 and 0092 (who opens the TV and the cards), plan §5.3 (a hero's code).
- Context: the client was written for this year's browsers and nobody had asked what an older one
  does with it. Measured on the build before this decision:
  - **The page did not load at all in Safari before 16.4** (iOS 15 and 16.0–16.3): three regular
    expressions with lookbehind in the DM's text are a syntax error there, and one syntax error in
    the one script leaves every screen blank — the player's card too.
  - A hero's code could not be read there, nor in Chromium before 103: it is raw DEFLATE, read
    with `DecompressionStream('deflate-raw')`.
  - 156 uses of `color-mix()` (Safari 16.2, Chromium 111), 112 of container units (`cqh`/`cqw`,
    Safari 16, Chromium 105), six of `dvh`/`svh`, one `:has()`. A declaration with `var()` and an
    unknown function is not dropped by an old browser: it is kept, found wrong when used, and the
    property falls to nothing — borders and tints vanish, the TV's type falls to the default size.
  - `AbortSignal.timeout` (Safari 16, Chromium 103) in every send to the relay.

## Decision

1. **The floor.** A player's card, the picker, the shelf and the TV open in **Safari 15.4**
   (iOS and iPadOS 15.4–15.8: every device that stopped at iOS 15 can have it) and **Chromium 94**
   (the browsers of 2023's TVs — LG webOS 23, Samsung Tizen 7 — and newer). The DM's book is led
   on a current browser (Safari 16.4, Chromium 111): it opens on the floor, but its fight sheet
   and its TV in the corner are sized by containers, which the floor does not have.
2. **Scripts load on the floor.** The build's target is `chrome94` and `safari15.4`. No lookbehind
   in a regular expression (`dm/cards.ts` takes the character before a match into the match). A
   hero's code is read by the browser's stream where there is one and by the page's own decoder
   where there is not (`player/inflate.ts`, raw DEFLATE, unit-tested against zlib). A send to the
   relay gives up by a timer where `AbortSignal.timeout` is missing.
3. **Styles keep their look on the floor, and stay as written above it**
   (`scripts/table-floor/css-floor.ts`, a PostCSS plugin of the client's build). For every
   declaration with `color-mix()`, a container unit or `dvh` it writes what the floor reads in its
   place and moves the declaration itself into `@supports` right after its rule. A mix of a custom
   property with `transparent` becomes that colour at the mix's share through the property's twin
   of three numbers (`rgba(var(--accent-rgb), 0.35)` — the same colour exactly); a mix of two
   written colours is worked out; a mix of a property with another colour becomes the heavier of
   the two. A container unit becomes the viewport's, which on the TV — its own container — is the
   same size. Every custom property that holds a colour gets its twin; the page sets
   `--accent-rgb` beside `--accent`.
4. **The floor is checked on every build** (`pnpm run table:floor`, in `validate` and in CI after
   the client's build): a modern value outside `@supports`, a range in a media query, `:has()`,
   a lookbehind, a class static block, an array method newer than the floor, or an unguarded
   `AbortSignal.timeout` / `DecompressionStream` in `dist` fails it.
5. **And played**: the journey `tests/table/floor.spec.ts` takes the `@supports` blocks, the
   stream and the timeout away from a new browser and compares every drawn element's colours and
   type sizes before and after.

## Consequences

- New styles are written as before, with `color-mix()` and container units; the build writes the
  floor. A colour that is mixed gets its twin by being set to a written colour in a stylesheet,
  or by the page setting `--<name>-rgb` with it.
- The stylesheet grows by about a quarter (373 KB with the fonts in it, 199 KB packed).
- On the floor a mix of a property with white, black or another property is the heavier colour:
  a few edges and one gradient differ from the new look. Nothing vanishes.
- **Not run on a real old engine.** No Safari 15 or Chromium 94 is on this machine and none was
  fetched; the measure is the vendor tables, the build's check and the journey above. A real
  iPhone on iOS 15 and a real TV's browser may still show something these do not.
- Below the floor (iOS 14, a TV of 2022 or older) nothing is promised: a TV that old is better
  fed from a laptop or a phone by cable or by cast, as the plan says.
- The native shells are not touched: their web views are the device's own, and LTW Player's
  lowest iOS is its own decision.

## Alternatives considered

- **Rewriting the 156 mixes by hand** into written colours: the look would be fixed for every
  book, where a mix follows each book's accent.
- **A fallback declaration before each modern one, in the same rule**: works for a value without
  `var()`, fails for one with it, and the minifier may fold the pair.
- **A runtime polyfill** that reads the stylesheet in the page: late, and it would run on the
  very devices that have the least to spare.
