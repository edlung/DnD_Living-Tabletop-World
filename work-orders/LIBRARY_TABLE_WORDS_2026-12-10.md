# Work order — the books written the table's way, 2026-12-10

Owner: «Давай сделаем все что еще осталось в работе» (`reviews/OWNER_LIBRARY_REST_2026-12-10.json`).
This order is the first part of that list: the two text passes the playtest's second part left
open (`reports/PLAYTEST_FIXES_B_2026-12-09.md`, «Waits for the owner»).

## Scope

- Dice in the books' Russian prose are written as the table writes them: «1к6 + 3», «к20».
- A step that sends the DM to a fight's card names the page and the button: «на странице «Стол»,
  с кнопкой «Начать бой»».
- Both in the sources and in every copy; the standard, the audit and the fix and apply tools hold
  the rule from now on.

## Out of scope

- The 13 weak books and the owner's two product decisions: the next parts of the same list.
- File names, identifiers and English texts that hold «d20»; records of past work.
- Merging and deploying: the owner's.

## Done when

`python3 -B scripts/campaign-text/table_words.py --check`, `dm_word.py --check` and the text audit
exit 0, all 55 books build, `scripts/ci-local.sh` passes, and the report says what was checked.
