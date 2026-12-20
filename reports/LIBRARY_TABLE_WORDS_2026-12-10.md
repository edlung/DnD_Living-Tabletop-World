# The books written the table's way — completion report

Owner: «Давай сделаем все что еще осталось в работе»
(`reviews/OWNER_LIBRARY_REST_2026-12-10.json`); work order
`work-orders/LIBRARY_TABLE_WORDS_2026-12-10.md`. Branch `claude/library-text-passes` from main
47555c86. The first part of that list; the 13 weak books and the two product decisions follow.

## What changed

- **Dice.** The books wrote «1d6 + 3», the table's buttons and journal write «1к6 + 3». Every die
  in the books' Russian prose is now written the table's way: 238 places in the sources of 48
  books, 2 963 places counting every copy (the DM books, packages, table editions, the studio's
  kept pages). The table read both spellings before and after; nothing in the client changed.
- **The fight's card.** 178 steps in 54 DM books sent the DM to «странице стола». The page is
  called «Стол» only on a narrow screen and has no name on a wide one, so a step now names the
  page and the button the card carries: «карточка боя — на странице «Стол», с кнопкой «Начать
  бой»»; inside a longer sentence (six steps) only «на странице «Стол»».
- **One tool**, `scripts/campaign-text/table_words.py` (`--check` exits 1 while either is left),
  on `copies.py`, which it shares with `dm_word.py`: 831 files changed, 386 digests refreshed.
- **The rule holds from now on**: `docs/CAMPAIGN_TEXT_STANDARD.md` §1 says «1к8 + 2»; the audit
  refuses a Latin die and the old phrase in the sources (`dice-latin`, `fight-card-page`);
  `apply.py` refuses both in a new text; `fix_terms.py` writes «к».

## Choices the session made (the owner's to overrule)

1. **Dice the table's way, not the standard's.** The text standard of 2026-11-23 said «1d8 + 2»;
   the table, built later, writes «1к20+3» on every button. The playtest took the table's side
   for «Ночь в „Сломанном колесе“» (ADR 0112); this pass does the same for the library and
   turns the standard's line over.
2. **The button is named with the page.** «Начать бой» is what the card shows before a fight; a
   step is read before it.
3. **Only Russian prose changes.** A file name (`dice-d20.png`), an identifier and the built-in
   adventures' English texts keep «d».

## Checked

- `table_words.py --check` and `dm_word.py --check` — nothing left; the text audit exits 0 for 55
  books with the two new rules.
- All 55 books build; in the built packs no Latin die and no «на странице стола» is left (817
  dice with «к», 178 steps with the new words).
- «Маяк Между Ветрами»: the built book before and after differs only in «d20» → «к20» and the
  steps' phrase.
- `bash scripts/ci-local.sh` passes on this tree: format, lint, typecheck, context budget, 640 unit
  tests, builds, the floor, 316 of 316 journeys (Chromium and iPad WebKit).

## Not checked

- The 2 963 dice were not each read after the change; their shapes (twelve, «1d4» to «4d10») and
  the eleven steps where the phrase stands inside a sentence were.
- A real tablet, phone or TV.

## Waits for the owner

- Merging and deploying (with the rename of the DM's word, merged as main 47555c86 and not yet on
  the site): a static release with all 55 books rebuilt; the relay does not change.
