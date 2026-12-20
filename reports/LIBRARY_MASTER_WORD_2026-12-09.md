# The DM is «мастер» in the books — completion report

Owner: «Да, начинай» to «Начинать проход «ведущий» → «мастер» по библиотеке?»
(`reviews/OWNER_LIBRARY_MASTER_WORD_2026-12-09.json`); work order
`work-orders/LIBRARY_MASTER_WORD_2026-12-09.md`. Branch `claude/library-master-word` from main
36c10e96.

## What changed

- **The books.** The DM's «ведущий» is «мастер» in every book, in the case the sentence needs
  («ведущего» → «мастера», «ведущему» → «мастеру», «ведущим» → «мастером»), capitals kept: 848
  places in 52 DM books, 32 505 places in 2 188 files counting every copy of the texts — the
  sources, the DM books, the packages and table editions, the studio's kept HTML, SVG maps and
  README. 636 digests in `library.json` and `verification.json` follow the changed files.
  «Ночь в „Сломанном колесе“» was corrected before and did not change.
- **One tool for it**, `scripts/campaign-text/dm_word.py`: the same word-level change in every
  copy, so the copies stay equal; `--check` exits 1 while a DM «ведущий» is left. The text audit
  runs the same test over the sources (`dm-word`), so the word cannot come back unnoticed.
- **The tools and the standard say «мастер»**: `fix_terms.py` turns a stray «DM» into «мастер»,
  the audit's messages name «персонаж мастера» and «карман мастера»,
  `docs/CAMPAIGN_TEXT_STANDARD.md` §1 has the rule.
- **The table's client** reads the party's line both ways («5 игрока + мастер» and the older «+
  ведущий»): a book laid on a shelf before this change still opens with «5 игроков и мастер».

## Kept: «ведущий» that is not the DM

Read one by one; listed in the tool's `KEEP`. All feminine and plural forms in the library are
people of the story or participles and were left as they are.

| Book                                                                       | Kept                                                                                                        |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `mountain-wedding`                                                         | «ведущий гору», «ведущий Арему» — the walker who leads a mountain; the clue «Шаг без ведущего»              |
| `winter-caravan`                                                           | «мул без ведущего» — the one who leads the mule                                                             |
| `sky-archipelago`                                                          | «ведущий исполнитель» — the crew's lead performer                                                           |
| `absent-voters`                                                            | «стол ведущего» — the hostess's table in the hall                                                           |
| `dragon-retirement`                                                        | «ведущим прогулки»; «щель, ведущая в карман»                                                                |
| `red-dune-post`                                                            | «ведущим праздника», «не объявлять его ведущим»                                                             |
| `lantern-court`, `silent-frequency`                                        | «ведущий протокола», «ведущий журнала» — a player's turn to keep the record; «ведущая эфира»                |
| `small-banner`                                                             | «ведущим группы»                                                                                            |
| `hollow-choir`, `glass-republic`, `last-round`                             | participles: «ведущий Ирину», «коридора, ведущего к», «не ведущий разговор»                                 |
| `root-city`, `copper-canyon`, `storm-kitchen`, `rain-bureau`, `lighthouse` | feminine and plural: «ведущей праздника», «Ведущая знает…», «ведущая та», «мостки, ведущие», «ведущую роль» |

## Choices the session made (the owner's to overrule)

1. **A craftsman of the story is named where he stood as a bare «мастер» beside the DM's text.**
   Twelve scenes in the library have both a craftsman and the DM. Where the craftsman opened a
   sentence of the DM's own text with no name, he would now read as the DM, so he is named: in
   «Маяк Между Ветрами» six places say «Ильер» («Ильер выдаёт универсальную перемычку»); in
   `strike-fund` five say «Захар»; in `last-round` three say «Бек»; `ash-tithe` «Радом»,
   `winter-orchard` «Бохан» and «Сута», `bellwether-hollow` «Этот мастер», `basalt-bloom` «НИП»
   (twice, as the scene's own text says). A craftsman with his trade or name beside the word
   («мастер путевых отметок», «мастер Ильер») was left alone.
2. **Two sentences reworded.** `mountain-wedding`: «„Ведущий гору“ — ходок у камня; а того, кто
   ведёт игру, книга зовёт мастером». `impossible-fair`: «…а не скрытое соревнование, устроенное
   мастером игры» (the sentence also speaks of «лучшего мастера»).
3. **The studio's kept outputs are renamed too** (HTML books, maps, README, the packages'
   variants), as `spread.py` does for any text: the copies stay equal to the sources.
4. **Records of past work keep their word**: `campaigns/distinctness/`, `reports/`,
   `docs/playtest/`, `docs/design/`, the ADRs.

## For the owner to know

- 37 books have craftsmen called «мастер» in the story («мастер полозьев», «мастера Круга»).
  With a trade or a name beside it the word reads as before; the bare ones beside the DM's text
  are named (choice 1). A reader may still pause at one — say so and it is named too.
- A table that already keeps a book offline shows the old word until the book is refreshed from
  the shelf; the party's line reads right either way.

## Checked

- `python3 -B scripts/campaign-text/dm_word.py --check` — 0 places left; every «ведущ…» that
  remains in the library was listed and is one of the kept places above.
- The copies' wording that the sources do not hold (132 word pairs in HTML, README, packages)
  was read: all the DM.
- `python3 -B scripts/campaign-text/audit.py` — exit 0, 55 books.
- All 55 books build (`node scripts/table-packs/build.ts --library`); in the built packs the old
  word stands only in the kept places.
- In the table (Chromium): «Маяк Между Ветрами» opens with «4 игрока и взрослый мастер», the
  book's search for «ведущий» finds only «ведущую роль героев».
- `bash scripts/ci-local.sh` — every step of CI: format, lint, typecheck, context budget (0 over
  target), 640 unit tests, the clean build, the packs of three books, the client's build, the
  floor under old browsers, 316 journeys of 316 in Chromium and iPad WebKit.

## Not checked

- The 32 505 places were not each read after the change: the 1 390 distinct places of the
  sources and DM books were read by form and neighbour before it, the books with a host or a
  leader in the story in full; the rest follows the same rule.
- A real tablet, phone or TV.

## Waits for the owner

- Merging and deploying. A deploy is the static release with all 55 books rebuilt; the relay does
  not change.
- The other two text passes: «NdN» dice in the prose of seven books; the steps' «карточка боя —
  на странице стола» (about 175 places).
