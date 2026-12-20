# 0114. A hero's own path, in every book

- Status: **Proposed** 2026-12-14. The owner: «В «Маяке Между Ветрами» появилась система развития
  героев. Нужно сделать это для всех кампаний.» (`reviews/OWNER_HERO_GROWTH_2026-12-14.json`).
  The rules are the three-hero edition's; where they live in the table client, what the DM sees of
  them and the form of a book's words are the session's.
- Context: the separate edition of «Маяк» for three heroes (`editions/lighthouse/`, 2026-12-13)
  has «Пути героев и уговоры» written for its three heroes, inside its own pages. The shelf has 54
  books and 397 heroes, one client for all of them (`apps/table`), phones that talk to the book
  through the relay, and paper. A hero there grew by levels only: the same for every Fighter.

## Decision

1. **The mechanism once, the words by book.** `apps/table/src/growth/` is the system; a book has
   its words in `campaigns/<book>/assets/table-editions/growth.json` — for each hero a beginning
   and two paths, for every two heroes a pact. The pack's builder checks the file
   (`scripts/table-packs/growth.ts`) and carries it as `Campaign.growth`; a book without one shows
   nothing of it anywhere.
2. **The rules are the edition's.** A deed played at the table and written down opens its path; the
   player chooses; the path gives one technique for the adventure, with the DM's consent; used, it
   can be handed on, and something small stays for good. Two heroes give each other a word, keep
   it — or break and mend it together — and get one joint move; a mended word gives another one.
   A level, an ability, hit points, an item and a roll are never touched by it.
3. **Each step asks for a sentence.** What opens the next step is what was played, in the player's
   or the DM's own words; the two deeds of a hero are two different ones. A step can be taken back,
   with the words kept as a draft.
4. **Both can write.** The player on the card («Мой путь»), the DM on the hero's spread of the
   book («Пути героев», after the heroes' pages). The phone and the book keep one record: the card
   puts its rows into what the relay keeps (`kept`), the book sends its rows with `tell`; a row
   has its time, and the newer one wins on both sides. A time more than a day ahead of the reader's
   clock is not taken, since it would outrank every change after it; the device itself keeps such
   rows and dates them anew once its clock is put right. The relay is not changed. A table without
   phones plays the whole of it from the book or from paper.
5. **What is whose.** The player reads the deed, the technique, what is handed on and what stays,
   and the pact; the beginning, its three continuations and the prompts by scene are the DM's. The
   prompts stand on the scene they are for, only for the heroes at the table and only while the
   step is open. Nothing of it goes to the TV.
6. **The book asks at the right time.** The evening's opening says whose deed, technique or joint
   move has a scene tonight; the evening's ending who went how far, and the last evening's — a
   word for the epilogue. «Найти» finds a path by its names.
7. **Every pair has its own words.** The party is any three to eight of the book's heroes, so a
   book of eight has twenty-eight pacts. A hero's own texts name no other hero, since any of them
   may be absent, and nothing a player reads names a person or a place of the story.
8. **A path belongs to the hero, not to the class.** The class can be changed at the table
   (ADR 0107), so no technique leans on one.
9. **The words are held by a rule.** `docs/CAMPAIGN_TEXT_STANDARD.md` §10 says how they are
   written; `scripts/campaign-text/growth.py` checks a book and the audit checks them all.

## Consequences

- A book carries about 55 thousand characters more; its pack grows by some 110 KB, 28 KB
  compressed.
- A new hero needs two paths and a pact with every other hero of the book; the pack's builder
  refuses a book whose file misses one, and `books.test.ts` a book without the file.
- The two built-in adventures are not on the shelf and have none; they need theirs before they go
  there.
- The three-hero edition keeps its own copy of the system and its own saves: its archives are
  published and their digests stay.
