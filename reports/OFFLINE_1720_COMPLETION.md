# Offline Stage 1720 — a book for one evening: completion report

Authority: `reviews/OWNER_TABLE_MORE_STAGES_2026-12-03.json` (item 5), work order
`work-orders/OFFLINE_1720.md`. Branch `claude/offline-1720-one-evening` on
`claude/offline-1710-table-by-code`.

## What changed

- **A new book, «Ночь в «Сломанном колесе»»** (`broken-wheel`, «Классическое фэнтези: одна ночь в
  придорожной корчме», 12+), the library's 54th: a storm traps travellers at the inn at Alder
  Crossing; a wounded courier brings a sealed letter that the baron's steward sold the bridge's
  toll to the bandit Кривой Вальд; one of the guests is the bandits' spy (five clues point to the
  pedlar Савва; the hunter and the «student» are false leads with secrets of their own); the scouts
  break in through the cellar; a calm before dawn with a choice (a bargain or a forged letter, a
  trap, preparation); the final fight in the rainy yard, where Вальд bargains below half his hit
  points and yields or flees at a quarter; the dawn with five consequences. One evening, eight
  pages, about 2 hours 40 minutes; a DM's pocket of rumours, places and passers-by.
- **Five heroes** (Бран, a Fighter; Лета, a Cleric; Ивар, a Bard; Ома, a Wizard; Тарас, a Ranger);
  parties of 3 (two men and a woman), 4 and 5. Two fights, counted for each party: the cellar
  about 30–32 % of the party's hit points over 3.5 rounds, the yard 54–58 % over about 5.
- **35 pictures** from the OpenAI image model through Codex CLI, in one painterly style: the cover,
  11 portraits, 15 figurines (heroes, people, four kinds of foes, each its own), 4 rooms of the
  inn, 2 battle maps, a cutaway of the inn. Originals in
  `~/Documents/living-tabletop-world-art/broken-wheel-2026-12-03/`; prompts in
  `assets/prompts.json`.
- `fixtures/campaign-library/index.json` (54 books), `campaigns/interface/themes.json`, the
  library's test (54; a book of fewer than three evenings stays at level 3), the check page's
  words without a count of books, the docs' counts.

## Checks

- `pnpm run validate` on this branch: format, lint, types, context budget (446 files, none over target), 559 unit tests (the library's test over all 54 books among them), the build, the floor, 229 journeys passed and 9 skipped.
- The pack built (`node scripts/table-packs/build.ts --books broken-wheel`: 103 files, 5.8 MB).
- The book opened in a browser at 766 px from its file: the shelf's card, the title page with «Кто
  играет», the evening's story, the heroes, the people, a fight's page, a Bard's card and the TV.
  The layout audit's only finding is the title page's level row, as in every book on main.

## Not checked

- `scripts/campaign-text/audit.py` reads `campaigns/**/source/`, which the book does not have; on
  a copy it found no wrong rules word, and flagged the scenes' read-alouds (73–96 words) as shorter
  than an evening's opening, by design.
- No critic read the story, and nobody played it. The owner reads every written phrase before it
  reaches a table.
- The book has no painted dice and controls of its own (`table-ui`) and no book materials: it uses
  the defaults.

## Limits

- Not merged, not deployed.
