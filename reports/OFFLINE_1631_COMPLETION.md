# Offline Stage 1631 — the heroes' builds: completion report

Authority: `reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`, work order
`work-orders/OFFLINE_1631.md`, ADR 0102. Branch `claude/offline-1631-builds` on
`claude/offline-1630-hero-builds` (merged as PR 175).

## What changed

- **Twelve builds, three a class** (`scripts/table-packs/hero-builds.ts`): fighter — defender
  with a shield, striker, marksman; rogue — duelist, scout, charmer; cleric — healer, guardian,
  pilgrim; wizard — scholar, maker of instruments, sage. Each has its six abilities, skills,
  weapons, armour and shield.
- **Every hero is named a build** beside its book's editions (`heroes.json`, 392 heroes), chosen
  from the hero's description, no two heroes of one class in a book alike while the class has
  builds left. `node scripts/hero-builds/cli.ts` names them; one written by hand is kept.
- **The pack's sheet is worked out from the build**: armour class from the armour, the shield and
  Dexterity; hit points from the class's die, the level and Constitution; the build's abilities,
  skills and weapons. 27 different sheets where there were five. Armour class: fighters 15–18
  (it was 11), clerics 14–16 (11), rogues 14 (13), wizards 11–12.
- **29 books without arms keep their look**: their heroes keep the weapons they had, a shield goes
  only to a hero described with one, and the protection is named plainly.
- **The armour is among the hero's things**, said on the hero's own jacket or shield where the
  book gives one, added where it does not.
- **Seven weapons more** on the card (battleaxe, warhammer, mace, shortsword, dagger, longbow,
  light crossbow), pictured from the product's kit. No new picture was made.

## Checks

- `pnpm run validate` on the branch: format, lint, types, context budget (388 files, none over
  target), 466 unit tests, the build, the floor, 181 journeys passed and 9 skipped (Chromium and
  iPad WebKit).
- New unit tests `scripts/table-packs/hero-builds.test.ts` (10): every build's weapons, skills
  and armour are known to the card; armour class by the rules for each kind of armour; the sheet
  a build makes, hit points at two levels; the hero's own weapons and shield kept; a sheet left
  alone for no build, an unknown one or another class's; the armour's name in a book of arms and
  a book without; builds chosen by description, none twice in a class, the round begun again.
- The library's test (all 53 books): every hero has a build of its own class, every weapon is
  known and pictured, fighters stand at armour class 15 or more and clerics at 14 or more, and
  heroes of one class in a book differ.
- Journey `tests/table/builds.spec.ts` (2 × 2 browsers): Финн's card says 18, his own jacket and
  shield say what they give, Ася's 14 and Мика's 12; the DM's Heroes page says the same.
- By eye and by the layout audit: the card's things at 390, 766 and 320 px.

## Not checked

- Each of the 392 choices against the hero's portrait: the choice follows the description's
  words, and the file is where one is corrected.
- A fight with the new armour classes at a real table.

## Limits

- Heroes are now harder to hit than the fights were written for; the fights were already too
  light. Stage 1640 counts them anew.
- A book of arms gives its heroes the build's weapons, whatever the edition gave before; a
  weapon the picture shows and the build lacks is corrected in the file.
- Spells are untouched: a caster's card already adds its class's set to the book's two.
- Not merged, not deployed.
