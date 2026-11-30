# Campaign critics of 2026-11-30

Read-only reviews of all 55 campaigns, written on the owner's request of 2026-11-30
(`reviews/OWNER_CAMPAIGN_CRITICS_2026-11-30.json`, `work-orders/CAMPAIGN_CRITICS_2026-11-30.md`).
They are a historical analysis of the texts as they were at the commit that added them, not
instructions: the texts may have changed since.

- Start with the summary `reports/CAMPAIGN_CRITICS_2026-11-30.md`; open one campaign's folder
  only for the campaign you work on. Do not load this directory wholesale. A campaign has
  `<id>/review.md` (one critic: plot, twists, branches, descriptions, dialogue, language); the two
  pilot campaigns `glass-republic` and `root-city` have `<id>/story.md` (plot, twists, branches)
  and `<id>/prose.md` (descriptions, dialogue, language) instead.
- `LIBRARY.md` holds what repeats across campaigns. `BRIEF.md` is the critics' brief.
- Addresses `<file>.json#<path>` are those of `scripts/campaign-text/dump.py`: for a library book
  the file is under `campaigns/**/<id>/source/`; for `ravenford` and `hollowmere` it is under
  `fixtures/<name>-ru/` (`book.json#.chapters[0]…` is the book).
- `prepare.py` rebuilds the reading chunks the critics read; `collect.py` checks the reports.
