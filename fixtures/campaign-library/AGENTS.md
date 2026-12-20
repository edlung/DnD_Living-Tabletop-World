# Campaign library (generated)

Written by the studio's `scripts/campaign-library/build.ts` from `campaigns/` until offline Stage
1270 retired it (git history up to `194ca2ae`). Nothing regenerates these files now, and the table's
packs read `book.json` from here: a text changes only through `scripts/campaign-text/spread.py`,
which edits the source and every copy together and refreshes `library.json`'s digests. Each folder
holds one campaign the workshop offers: `library.json` (its variants, their package digests and
its pictures bound by package key, read from the campaign's own `assets/`), `packages/` and
`book.json` (the DM's book, ADR 0074 §2: the campaign's chapters and scenes as its source wrote
them; the DM's text, never a player's). Read `library.json` by key.
