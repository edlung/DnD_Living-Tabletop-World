# The Master's Book: eighth variant of the new web version

A working prototype of the whole web interface for a Dungeons and Dragons table in gothic dark
fantasy. The owner's brief: a book for the master, the player's character on personal phones, scenes
and fights on the TV, as close to a real tabletop game as possible.

The owner took it as the base of the new web client on 2026-12-23. The prototype itself is
`grimoire-prototype-2026-12-23.zip`, an archive on purpose: it is a sample to look at, and the client
that grew from it is `apps/table/src/grimoire/`. Unpack it and open `index.html` through any static
server; nothing is built and nothing is installed. The paths below are inside the archive.
`step-1` … `step-11` show the client after each step of `docs/GRIMOIRE_PLAN.md`, `trial/` the first
tries with other campaigns.

## The idea

- **The master holds a grimoire.** It fills the whole screen: no application header, no form
  controls. The left page is the campaign's own scripted evening, word for word and step by step;
  the right page is the plate of the moment and how to play it. A played step gets a mark of ink.
  Bookmarks lead to chapters, faces, heroes, the chronicle, the table and the rules. Wax seals at the
  foot are the great deeds: check, fight, rest, chance, hand out.
- **Reading ahead moves nothing.** The ribbon lies where the table is; the table goes on only when
  the master says so.
- **The TV is a gaming table.** Paintings stand in a carved altarpiece, painted miniatures stand
  before it, a board is laid down for a fight, dice fall on the wood. The eye comes down to the
  figure whose player throws.
- **The phone is the hero's sheet**: a portrait, a vial of blood for hit points, deeds, skills,
  belongings, a diary, and a tray of six dice. In a fight the player leads the own figure over the
  board.
- **Every campaign is a grimoire of its own** on the shelf.

## Screens

`#door`, `#home`, `#adventure-<id>`, `#gather`, `#hero`, `#master`, `#player`, `#player-<id>`,
`#tv`, `#stage` (all screens at once), `#guide`.

## Code

- `js/master/story.js` lays the script out page by page at any size: a line is never cut, a long
  passage goes on overleaf from the next sentence. `js/master/flip.js` turns and bends the leaf.
- `js/master/card.js`, `tools.js`, `fight.js`, `map.js`, `leaves.js` are the right page, the seals,
  the fight, the printed board and the spreads behind the bookmarks.
- `js/world.js` is the table as a place: perspective, candle light, shadows, depth of field, figures
  carried by a hand. `js/setting.js` turns the state into what stands there and where the eye is.
- `js/data/script.js` is taken word for word from
  `fixtures/campaign-library/thorn-abbey/book.json`; only ties to pictures, checks and letters are
  added.
- `js/table.js`, `js/fight.js`, `js/table-player.js` are the rules; `js/far.js` shares the table
  between devices when the page is opened as an artifact.
- `node check.mjs <address>` plays the evening in three windows.

## Letters and art

The gothic Russian typeface `fonts/gotik.ttf` is made by `build-font.mjs` from three sheets of
letters drawn by the OpenAI image model: every letter is traced along its edge. Every picture is made
by the same model from `prompts.py` in the dated folder of originals
(`living-tabletop-world-art/grimoire-2026-12-23`); `build-art.mjs` cuts and shrinks them.

## Limits

- Evening one and the opening of evening two of one campaign are played; the other eleven books have
  a cover and a page.
- Miniatures have one pose: a fallen hero lies on the side, as on any table.
- Every other campaign already has painted miniatures on bases and boards seen from above in its pack;
  a trial with five of them (2026-12-23) stood on this table unchanged. What is left to do for them
  is in `docs/GRIMOIRE_PLAN.md`.
