# Heroes' development in every campaign, 2026-12-14

The owner: «В «Маяке Между Ветрами» появилась система развития героев. Нужно сделать это для всех
кампаний.» (`reviews/OWNER_HERO_GROWTH_2026-12-14.json`). Branch `claude/hero-paths-library` from
main de9a65ec. Decision: `docs/adr/0114-a-heros-own-path.md`.

## What is brought over

«Пути героев и уговоры» of the three-hero edition (`editions/lighthouse/path-*.js`,
`hero-paths.js`, `hero-scenes.js`), with the same rules:

- A hero has two paths. A deed played at the table opens its path; the player chooses; until the
  technique is used the choice can change to the other path if its own deed was played.
- A path gives one technique, used once an adventure with the DM's consent; after it the hero
  hands the experience on, and what is left stays for good («Теперь всегда»).
- Two heroes make a pact, keep it (or break it and mend it together) and get one joint move for
  the adventure; a pact that broke and was mended opens another one.
- The DM has a scene to begin a hero's story, a continuation for each step, the scenes of the book
  where a deed or a technique fits, and a word for the epilogue.
- No level, ability, hit point, item or roll changes. Nothing of it goes to the TV.

## Part 1 — the mechanism, once for all books

- `campaigns/<book>/assets/table-editions/growth.json` beside `heroes.json`; checked and put into
  the pack by `scripts/table-packs/growth.ts`; `Campaign.growth` in the client.
- `apps/table/src/growth/`: the shape, the rows and their rules (pure, tested), the store, the
  words, the markup both screens share.
- The player's card: «Мой путь» with the pacts, the slip to write in, the jump «Путь».
- The DM's book: a spread for each hero at the table after the heroes' pages; what fits the open
  scene on the scene's page; whom to offer a move tonight on the evening's opening; who went how
  far on the evening's ending, and the epilogue on the last one; search; the journal's line.
- The phone and the book keep one record over the relay as it is deployed: the card's `kept` with
  the rows alone, the book's `tell` of the kind `growth`. The newest row wins.
- Paper: a hero's printed sheet has the path with lines to write on.
- Defects met on the same screens are mended in passing and named in the report; the journeys get a
  relay of their own (`tests/table/relay-server.ts`), because the whole run shares one address and
  met the product relay's limit, which stays as it is.

## Part 2 — the words, book by book

- The shelf's «Маяк»: Ася, Тэс and Финн as in the edition, their prompts tied to this book's
  scenes; Мика and Мика's three pacts written anew.
- The other 53 books: two paths for each of 393 heroes, a pact for each of 1 282 pairs, in the
  book's own voice and for its age. Written by the session's own model, one writer a book, from a
  digest of the book and `docs/CAMPAIGN_TEXT_STANDARD.md` §10; checked by a script and read by
  another reader; the DM's prompts name scenes the book has.

## Checks

`pnpm run validate`; `python3 -B scripts/campaign-text/audit.py`; every book built; journeys
`tests/table/growth.spec.ts` (card, book, both together over the relay); the screens looked at in
Chromium at 1440, 768, 766 and 390 px, the book's day and night page; `ui-layout-audit`.

## Out of scope

The built-in books that are not on the shelf, the three-hero edition and its archives, the relay,
merging and deploying.
