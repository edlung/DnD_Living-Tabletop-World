# Work Order — the library's roll-out (stage D of the review of 2026-12-21)

Authority: the owner's «займись доработкой оставшихся кампаний», 2026-12-24
(`reviews/OWNER_LIBRARY_ROLLOUT_2026-12-24.json`). Plan: `reports/CAMPAIGN_LIBRARY_REVIEW_2026-12-21.md`,
stages D–F. Merging and deploying stay the owner's.

## Scope

52 of the 56 reviewed books: all but the pilot's three and Hollowmere.

- **47 books in full** — at least one of plot, twists, branches and play was scored under 6.
- **5 books by their findings only** — `marrow-crown`, `rain-check`, `clockwork-carnival`,
  `mountain-wedding`, `ravenford`: every one of the four stands at 6 or higher. Critical and major
  findings that still hold are repaired; nothing else is rewritten.

Series of about three books, the weakest first by the sum of the four scores; each series is one
pull request from main. The queue with the scores is in `reports/LIBRARY_ROLLOUT.md`.

## A book's road

1. A writer reads the whole book, the review and the heroes' sheets, and writes a design. Where the
   meaning of the book would change, the owner is asked before a word is written.
2. The same writer rewrites the texts and the scripts, evening by evening.
3. An independent critic reads the book whole with the review's own brief; the writer repairs.
4. A second critic, who knows nothing of the first, does the same; the writer repairs.
5. A proof-reader reads it whole once more and repairs without redesigning.

A book of the second kind goes through one writer and one independent reader.

## Boundaries

Prose fields, scene scripts, an evening's list of people, the roll buttons and the place of the
master sheet change (`spread.py`, `steps.py`, `refs.py`); evenings, scenes, clues, handouts, people,
fights and endings are neither added nor removed; creatures, counts and grids stay. No new art.

## Done when, for each series

`pnpm run campaigns:text` and `pnpm run campaigns:text:test` find nothing; unit tests, format, lint
and typecheck pass; the books' packs build; each book is opened in the Master's Book and looked
through; hosted CI is green; the report has the scores before and after and what stays open.
