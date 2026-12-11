# Work Order — the twelve remaining weak books

Authority: the owner's «Давай сделаем все что еще осталось в работе» on 2026-12-10
(`reviews/OWNER_LIBRARY_REST_2026-12-10.json`), part 3 of that request. Branch
`claude/weak-books-2`, stacked on `claude/library-classes` (part 2), its own pull request. Merging
and deploying stay the owner's; he chose to deploy everything together at the end.

## Scope

The 13 weak books the story critique of 2026-11-30 left after stage B
(`reports/CAMPAIGN_TEXT_FIXES_AB_2026-12-03.md`), less Hollowmere: it is not on the offline
table's shelf and its Russian book is generated from English. The twelve: root-city, lantern-mere,
bellwether-hollow, last-ferryman, last-round, familiar-school, three-magicless-days, strike-fund,
paper-sea, winter-orchard, red-dune-post, cedar-tournament.

The same goals as stage B: the opposing force makes visible moves in the middle evenings with
consequences the heroes meet; each middle evening has its own question; secrets come out through
discoveries, not a confession at the first question; the heroes' hooks lead somewhere; every
confirmed critical and major finding of the critique is answered.

## How

One writer per book reads the whole book and writes a patch of complete field texts with notes; an
independent reader checks it; the writer's second round answers the reader. The patch is carried
into every copy with `scripts/campaign-text/spread.py`; texts the tool reports left inside static
pages are carried by hand. Then each book is critiqued again by a fresh critic with the original
brief, the critic's critical and major findings are fact-checked, and the scores are compared.

A third round answers that critique inside the same boundaries: the findings the fact-check leaves
major, and the confirmed contradictions, unanswered branches, unwritten consequences, unnamed
people and continuity slips among the minor ones; the writer's notes name what was skipped and
why. An independent checker reads each third round against the fact-check and the book's current
text, for findings claimed fixed that are not and for new contradictions; a last small round
answers what it confirms. The scores are not measured again after the third round, and the report
says so.

## Boundaries

Only existing text fields change: no new keys, clues, handouts, scenes or people with plot weight.
What each clue proves, the endings and their requirements, numbers, difficulties and titles stay;
where a finding needs a number or a title changed, the owner decides. The books' `README.md` files
are author notes outside the table and are not rewritten here.

## Done when

`python3 -B scripts/campaign-text/audit.py` exits 0; every changed field's copies hold the new
text; format, lint, typecheck, context budget, unit tests and the table journeys pass
(`bash scripts/ci-local.sh`); each changed book's table pack builds; the report
`reports/CAMPAIGN_WEAK_BOOKS_2026-12-10.md` shows the scores before and after and what is left.
