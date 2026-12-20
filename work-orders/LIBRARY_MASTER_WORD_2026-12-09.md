# Work order — the DM is «мастер» in the books, 2026-12-09

Owner: «Да, начинай» to «Начинать проход «ведущий» → «мастер» по библиотеке?»
(`reviews/OWNER_LIBRARY_MASTER_WORD_2026-12-09.json`). Left open by the playtest's second part
(`reports/PLAYTEST_FIXES_B_2026-12-09.md`, «Waits for the owner»).

## Scope

- Every book of the library and the built-in adventures: the DM's «ведущий» becomes «мастер», in
  the case the sentence needs, in the sources and in every copy of the text (the DM books, the
  packages and table editions, the studio's kept HTML, maps and README).
- The word stays where it is someone of the story or a participle; each such place is read.
- The tools and the standard say «мастер»; the audit refuses the DM's «ведущий» from now on.
- The table's client keeps reading a book laid on a shelf before the rename.

## Out of scope

- «NdN» dice in the prose of seven books and the steps' «карточка боя — на странице стола»: the
  other two passes the report left open; not asked.
- The plans and reports of past work (`campaigns/distinctness/`, `reports/`, `docs/playtest/`,
  `docs/design/`): records of their time.
- Merging and deploying: the owner's.

## Done when

`python3 -B scripts/campaign-text/dm_word.py --check` and the text audit exit 0, all 55 books
build, the checks of `scripts/ci-local.sh` pass, and the report lists what was kept, what was
reworded and what was not checked.
