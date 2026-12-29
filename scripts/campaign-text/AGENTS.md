# Campaign text tools

The standard is `docs/CAMPAIGN_TEXT_STANDARD.md` (owner request 2026-11-23). These tools read and
write only prose string values of `campaigns/**/source/*.json`; reference fields (keys, ids,
links) are never touched. The series' builders are gone; `spread.py` carries a text change into
the copies the table and the kept studio outputs hold.

- `audit.py [slug]` — read-only findings: rules shorthand, internal keys, latin words, rules words
  in player text, directions to the DM inside a read-aloud text, texts below the standard's
  minimum, scenes without NPC dialogue, the rehearsed routes' references, the layers of a book
  that must agree (`layers.py`). Exits 1 while anything is left; hosted CI runs it in «Static
  checks» (`pnpm run campaigns:text`). It reads every book with sources, the two built-in
  adventures, and the shelf's books written straight into their DM book (`shelf/broken-wheel`,
  `shelf/ravenford`: `fixtures/campaign-library/<id>/book.json`). `exceptions.json` names the texts
  kept short or laid out on purpose (forms, charts, picture-card captions, battle setups), each
  with its reason; add one only with a reason. An exception from a layer rule names the rule:
  `"<rule>:<file><path>": "<reason>"`.
- `layers.py` — the layer rules (review of 2026-12-21, stage B), read by the audit: `copy-drift` (a
  source text missing from the DM book or the packages — change texts with `spread.py`),
  `hero-class-word` (a hero's card against the table sheet's class), `outcome-before-roll` (a script step that waits for the check before the roll step), `step-points-at-prose` (a step that sends the master to the scene's prose, which the page does not show), `check-dc-script` (a check
  card's difficulty the scene's steps do not name), `clue-unused` and `handout-unused`,
  `sheet-table` (rows of a master's sheet the client draws wrong or not at all), `title-relative-day` («вчерашний» in the name of a thing played on several evenings),
  `handout-before-unlock`, and the count of checks with a way «без броска» against
  `free-checks.json` (`free-check-added`: the count of a book may only fall;
  `free-check-baseline`: it fell — write the new number into the file). `COPIED` lists the fields
  the copies hold word for word; a new field the copies rebuild goes nowhere, one they copy goes
  there. Tests: `layers_test.py` (`pnpm run campaigns:text:test`).
- `growth.py [<book> …]` — the texts of the heroes' paths and pacts (`growth.json` beside a book's
  editions, §10): the address the book uses, another hero's or a story person's name in a player's
  text, rules words and numbers, empty words, a question that asks nothing, a hero's gender,
  prompts out of their turn or crowded in one scene, one turn of phrase all over the book, nine
  words two books share and — run over the whole library — a title another book already gave. The
  audit runs it over every book and reports a book without the file (`growth-missing`). The shape
  and the lengths are the pack builder's (`scripts/table-packs/growth.ts`).
- `routes.py <series>/<slug> <refs.json> [--check]` — the references of the rehearsed table routes
  (`source/table-routes.json`): sets the discovery's evening and clues, the lost fight's evening,
  a follow-up place in the source and the book, and checks them; the audit runs the same checks
  (`route-early-discovery`, `route-defeat-evening`, `route-unknown-*`, `route-book-copy`).
- `refs.py <series>/<slug> <refs.json> [--check]` — the references no text tool reaches, set in the
  source, the DM book and the packages alike: an evening's people (`participants`), what it finds
  and hands out (`clues`, `handouts` — a secret that comes out later moves with them; none may be
  left on no evening), where a clue lies (`places`), the roll buttons of a scene's check (`checks`, which must repeat the
  difficulties of its line), how long each scene takes (`minutes`), which
  evening a fight belongs to (`fights`: its level, and the book's last fight, follow), which entry of `table-guide.json` is the master sheet (`sheet`: it
  moves to evening 1) and whom each scene's text names (`names`: found anew, for the book's
  search). Tests: `refs_test.py`.
- `dm_word.py [--check]` — the DM is «мастер» in every book, as on the table's pages (owner request
  2026-12-09): renames the DM's «ведущий» in the sources and every copy alike and refreshes the
  digests; its `KEEP` lists the story's own «ведущий» (a walker leading a mountain, a mule's
  driver, a host), its `REWRITE` the sentences changed by hand. The audit's `dm-word` runs the
  same test over the sources.
- `table_words.py [--check]` — the books written the table's way (owner request 2026-12-10): dice
  as «1к6 + 3» in Russian prose, and a fight's card named by its page and button («на странице
  «Стол», с кнопкой «Начать бой»»); every copy alike, digests refreshed. The audit's `dice-latin`
  and `fight-card-page` hold both in the sources. `copies.py` is what this tool and `dm_word.py`
  share: the list of copies and the digests' refresh.
- `fix_terms.py [--dry] [slug]` — deterministic rules-word and key fixes; run prettier after it.
- `dump.py <series>/<slug> [--part …]` — a campaign's prose as addressed lines.
- `apply.py <series>/<slug> <patch.json> [--force] [--check]` — replace addressed texts in the
  sources with checks; `--check` writes nothing.
- `spread.py <series>/<slug> <patch.json> [--force] [--check]` — the way to change a text since the
  studio's builders left (offline Stage 1270): runs `apply.py`, then puts each new text wherever
  the old one stands — the DM book and packages under `fixtures/campaign-library/<id>/`, the
  editions in `assets/table-editions/`, the studio's last `package.json`, `variants/` and HTML —
  and refreshes the digests in `library.json` and `verification.json` that follow from a changed
  file. A series' digest of its whole source (`sourceSha256`) records the studio's last build and
  is left alone. Afterwards run `node scripts/studio-pages/cli.ts`: it carries the pages into the
  site's illustrated edition (a unit test fails without it). The built-in adventures (`fixtures/ravenford-ru/`, `fixtures/hollowmere-ru/`)
  have no `source/`: their `book.json` is edited in place.
