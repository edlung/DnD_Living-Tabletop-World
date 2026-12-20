# Work Order — Campaign texts after the critique, stages A (local fixes) and B (six weakest books)

Authority: the owner's «Local fixes, then 6 weakest» on 2026-12-03, answering the session's four
further stages (`reviews/OWNER_CAMPAIGN_TEXT_STAGES_AB_2026-12-03.json`). Stage A on branch
`claude/campaign-local-fixes` from main, stage B on `claude/campaign-weak-books` stacked on it; each
its own pull request. Merging and deploying stay the owner's.

## Stage A — local fixes (33 books)

The critics' major findings on read-aloud text and dialogue that stages 1–3 did not cover (61
findings): boxed text that decides for the heroes or stays generic, continuity slips, NPCs whose
lines sound alike. One writer per book, one independent reader per series who corrects and
finalizes. The six books of stage B are left to it.

## Stage B — the six weakest books

museum-midnight, copper-canyon, storm-kitchen, dream-orchestra, silent-frequency, absent-voters.
The antagonist acts in the middle evenings with consequences the heroes meet; each middle evening
has its own question; secrets come out through discoveries; the heroes' hooks lead somewhere; every
confirmed critical and major finding is answered. Writer, independent reader, final round per
book; then each book is critiqued again by a fresh critic with the original brief, and the scores
are compared.

## Boundaries

Only existing text fields change (or a scene's missing read-aloud): no new keys, clues, handouts,
scenes or people with plot weight. What each clue proves, the endings and their requirements,
numbers, difficulties and titles stay. A text changes through `scripts/campaign-text/spread.py`.
Stages C (repeated twists) and D (personal lines and style) wait for the owner's decisions.

## Done when

`python3 -B scripts/campaign-text/audit.py` exits 0; format, lint, typecheck, context budget, unit
tests and the table journeys pass; every copy of every changed field matches its source; each
stage's pull request is open with its evidence; stage B's report shows the scores before and after.
