# 0113. Bards and Druids widely, a Warlock for a book of any age

- Status: **Proposed** 2026-12-10. The owner answered the session's two questions
  (`reviews/OWNER_LIBRARY_CLASSES_2026-12-10.json`): the Warlock «без ограничений по возрасту»;
  the Bard and the Druid «Добавить широко» — the option read «Бард и Друид в большинство книг,
  где героев с магией хватает». The rules below are the session's reading of those words.
- Amends: ADR 0105 (§16 and its consequences).
- Context: ADR 0105 gave each new class the spare hero of the class it is taken from, one per
  book, and the Rogues' and Clerics' spares had gone to the Monk, the Ranger and the Paladin
  first: the library had ten Bards and six Druids against forty Barbarians.

## Decision

1. **A Warlock for a book of any age.** `CLASS.fromAge` is gone. No book changes today: the
   three books for eight and older have four heroes each and no spare hero to give.
2. **A hero called by a trade.** The Bard and the Druid carry their own trade words
   (`CLASS.calls`: a singer, a song, a lute, an actor, a herald; a herb, a forest, seeds, a
   gardener, a beast, a weather vane), matched at a word's start — stricter than the builds'
   signs, which tell one build from another and read «разноцветный» as a flower. A spare hero
   outside the smallest party — of a class taken from another, or of a class the book has
   another hero of — whose description names such a trade at least as strongly as its builds'
   signs call for its own class takes the new class (`callFor`; `node scripts/hero-builds/cli.ts
--class bard --called --keep druid`, then the Druid with `--keep bard`). Ten Bards and three
   Druids came this way.
3. **A hero the lot gave a class.** In a book whose heroes cast spells and that has no Bard or
   no Druid after that, a spare Paladin or Barbarian (for the Druid, the Paladin first; for the
   Bard, the Barbarian first) whose description calls for its own class by one sign at most
   takes it (`fillFor`; `--fill paladin,barbarian --loose 1`, then `--fill barbarian,paladin
--loose 1`). The Barbarian and the Paladin were the plentiful ones; the Monk, the Ranger, the
   Sorcerer and the Warlock are not taken this way.
4. **What a book says of its heroes' classes.** Eleven books said in the DM's text or a hero's
   role that the heroes are «воин, плут, жрец и волшебник» or «канонический воин третьего
   уровня»; they now say the class of each is on its sheet. A book's README (the author's notes)
   is left as written.

## Consequences

- Books with each class: Druid 31, Bard 27, Barbarian 19, Monk 17, Warlock 16, Paladin 16,
  Ranger 15, Sorcerer 12; Fighter, Cleric and Wizard 54, Rogue 53. Among the 44 books with
  magic the Barbarian is left in nine and the Paladin in ten.
- 42 heroes changed class: 25 Druids (12 from Paladins, 12 from Barbarians, one from a
  Sorcerer) and 17 Bards (nine from Barbarians, three from Paladins, three from Monks, two from
  Rangers). «Корона из чужих костей» keeps its Barbarian and its Paladin: the journeys open
  their cards, and a later run of the tool must leave that book's heroes as they are. Every
  fight of every party stays inside its band (`books.test.ts`).
- A hero's portrait was drawn for the old class: a Druid may hold the Barbarian's axe in the
  picture. The file beside the editions is where a hero is given back.
- A table that played one of these heroes finds the new class after the new pack, as ADR 0105
  says; a hero's copy a player keeps (ADR 0088) stays as it was copied.
