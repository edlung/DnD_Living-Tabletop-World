# 0102. A hero's build: armour, weapons, abilities and skills named beside the editions

- Status: **Accepted** 2026-12-02 by the owner's answers on queue 3
  (`reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`, finding 1 of the second readiness pass); every
  detail below is the session's (S) and stays the owner's to overrule.
- Amends: plan §5 (the heroes), offline Stage 1220 (what a pack carries), ADR 0101 (the file
  beside the editions).
- Context: every fighter, rogue, cleric and wizard of the 53 books had one sheet — 392 heroes, five
  different sheets. Nobody wore armour: armour class was 10 + Dexterity, a fighter's 11 and below
  a rogue's 13. The sheets stand in 270 edition files, each hero's again in every edition it is in.
  And 29 of the books are not books of arms at all: their heroes are editors, cooks and
  organisers, whom the editions call «канонический воин третьего уровня в … оболочке» — the class
  is the rules', the look is the book's.

## Decision

1. **A hero's build is named beside the editions**
   (`campaigns/<book>/assets/table-editions/heroes.json`, `heroes.<key>.build`, with `shield` and
   `weapons` where the hero differs from the build), and **the pack's sheet is worked out from
   it** (`scripts/table-packs/hero-builds.ts` `sheetWith`): the six abilities, the skills, the
   weapons, armour class from the armour, the shield and Dexterity, hit points from the class's
   die, the level and Constitution. The editions' own sheets are not rewritten: they stay what the
   builds are laid over (saving throws, spell slots, spells).
2. **Three builds a class**, the first the sheet its heroes had: a fighter who defends with a
   shield, one who strikes with a hammer, one who shoots; a rogue duelist, scout and charmer; a
   cleric healer, guardian and pilgrim; a wizard scholar, maker of instruments and sage. Fighters
   wear chain mail or studded leather (armour class 15 to 18), rogues leather (14), clerics a chain
   shirt or scale mail (14 to 16); wizards none.
3. **A book chooses for its heroes** (`chooseBuilds`, written into the file by
   `node scripts/hero-builds/cli.ts`): the build a hero's description calls for most, the heroes
   who say most choosing first, and among heroes of one class no build twice while another is
   free. A build written by hand is kept.
4. **A book without arms keeps its look.** Where fewer than two heroes are described with arms,
   each hero keeps the weapons the edition gave, a shield goes only to a hero described with one,
   and the armour is named plainly («Плотная дорожная одежда», «Защищает как лёгкий доспех»).
   The rules are the same in every book.
5. **The armour is among the hero's things**: said on the hero's own jacket or shield where the
   book gives one («Дорожная куртка Финна — защищает как тяжёлый доспех: КД 16»), added as a
   thing where it does not.
6. **Seven weapons more**, each with a picture the product's kit already has: battleaxe,
   warhammer, mace, shortsword, dagger, longbow, light crossbow.

## Consequences

- 27 different sheets where there were five; in a book no two heroes of one class are alike
  while the class has builds left.
- Heroes are harder to hit than the fights were written for, which were already too light
  (finding 2). Stage 1640 counts the fights anew for these sheets.
- A hero's code grows by a hundred characters or so (the longest is 1,844 of the 2,000 a code may
  hold).
- A table that has played keeps what its cards hold — hit points now, spent slots — and gets the
  new armour class, weapons and skills with the new pack.
- New classes (Stages 1632–1639) add their builds to the same table.
