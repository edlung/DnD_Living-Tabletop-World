# Offline Stage 1780 — the one-evening book at the others' level: completion report

Authority: `reviews/OWNER_TABLE_COMFORT_2026-12-03.json` (item 3), work order
`work-orders/OFFLINE_1780.md`. Branch `claude/offline-1780-book-look` on
`claude/offline-1770-beast-forms`.

## What changed

- **Its own painted look**, 44 pictures from the OpenAI image model through Codex CLI, with the
  book's own pictures as style references: `campaigns/interface/book-materials/broken-wheel/` (the
  cover, paper, tray, ribbon and eight parts' icons), `table-materials/broken-wheel.webp` (cart
  wheels and lanterns in the rain), `table-ui/broken-wheel/` (seven amber dice with iron edges, 24
  ability and skill icons). Originals in
  `~/Documents/living-tabletop-world-art/broken-wheel-2026-12-03/table-ui/`; prompts in
  `assets/prompts.json`.
- **A critic's reading** (`reports/evidence/broken-wheel-critique-2026-12-03.md`), fixed in
  `book.json` and the three editions: how the bandits knew of the letter (the steward told Вальд by
  day; Савва's lantern says Ника is at the inn); a hero at 0 hit points comes to after the fight
  with 1 hit point, no death saves; the yard's read-aloud no longer counts more foes than a table
  of three meets; the calm before dawn gives two of its plans, a deal needs a forgery, Савва's
  false signal pays when it works; Хедда's shot stated wherever she shoots; the dog driven off with
  the ham or any melee hit; the clay's clue explained; about three hours; the rest's words. Brought
  to the others' level: an evening's puzzle (who is the spy, three hints), a trinket on the way
  home, the pages' voices.
- The text check (`scripts/campaign-text/audit.py`, over a copy of the book in the shape it reads,
  outside the repository): no rules word to fix.

## Checks

- The full validation on this branch (see below); the pack built (147 files, 6.1 MB) with its 13
  materials and 31 painted controls.
- The book opened in a browser from its file at 766 px: the painted part icons on the bookmarks,
  the amber dice and the wheel-and-lantern ornament on a Bard's card, the title page, the story,
  the heroes, a fight, the TV. The layout audit's findings are the bookmarks' icons' height, as
  on main.

## Not checked

- Nobody played it; the owner has not read its words.

## Limits

- The cellar fight stays as counted; the critic found it easy by the rules' budget of experience,
  and its roster was not changed.
- Not merged, not deployed.
