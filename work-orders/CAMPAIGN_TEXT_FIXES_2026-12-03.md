# Work Order — Campaign texts after the story critique, stages 1–3

Authority: the owner's «начни с 1-3 подряд» on 2026-12-03, answering the session's proposal of six
stages that follow `reports/CAMPAIGN_STORY_CRITIQUE_2026-11-30.md`
(`reviews/OWNER_CAMPAIGN_TEXT_STAGES_2026-12-03.json`). Each stage its own pull request, stacked:
`claude/campaign-routes` (1) on main, `claude/campaign-leaks` (2) on it, `claude/campaign-language`
(3) on that. Merging and deploying stay the owner's.

## Stage 1 — the rehearsed routes (`source/table-routes.json`, 53 books)

1. Every prose field of the routes rewritten so that it tells this book's story: the refusal, the
   early discovery, the lost fight, the decision the book leads to and each evening's «Мелочь на
   обратный путь»
   name only people, places, things, times and consequences the book has.
2. The references made true: the early discovery stands on an evening by which its clues are
   found; the lost fight on the evening of its encounter; follow-up places exist.
3. The audit refuses a route whose discovery comes before its clues, whose lost fight is on
   another evening, or that names a missing place or clue.
4. Each book's routes read again by a second, independent reader.

## Stage 2 — secrets that reach the players too early (6 books)

black-sun-forge, salt-meridian, moth-court, silent-frequency, last-round, rain-check: what the
critics found in handouts and read-aloud texts rewritten so the players learn it when the story
reveals it; each repair read again by an independent reader. strike-fund, museum-midnight and
basalt-bloom were repaired with the nine critical findings.

## Stage 3 — the language and the read-aloud frame

1. The critics' language findings (grammar, agreement, typos, calques) that still stand,
   corrected in place.
2. The audit refuses a direction to the DM inside a text the book frames as read aloud (an
   evening's and a scene's `readAloud`, the `opening`).

## Boundaries

No new mechanic, key, person with plot weight or plot fact beyond what a repair needs; numbers,
difficulties, titles and endings' requirements stay. The schema of the routes stays: the table's
book reads it (`apps/table/src/dm/forks.ts`). A text changes through
`scripts/campaign-text/spread.py`, in the source and every copy. The structural stages 4–6 of the
critique's plan are not part of this order.

## Done when

`python3 -B scripts/campaign-text/audit.py` exits 0; format, lint, typecheck, context budget and
unit tests pass; every copy of every changed field matches its source; the changed books build as
table packs; each stage's pull request is open with its evidence.
