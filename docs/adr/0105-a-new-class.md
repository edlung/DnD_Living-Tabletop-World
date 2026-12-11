# 0105. A new class: how a class beyond the four comes into the books, and the Barbarian first

- Status: **Accepted** 2026-12-02 by the owner's answers on queue 3
  (`reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`: «Добавить новые классы», «Во все 53 книги», «Все
  восемь»). Every detail below is the session's (S) and stays the owner's to overrule.
- Amends: ADR 0085 (a class's subclass on the card), ADR 0102 (a hero's build), ADR 0104 (the
  count of a fight).
- Context: the library's 392 heroes were Fighters, Rogues, Clerics and Wizards, about two of each
  in a book. The owner asked for the other eight classes of the rules, in every book — the 29
  without arms too, where a class is the rules under the book's own look.

## Decision

1. **A class is added whole, a stage each**, in this order: Barbarian, Monk, Paladin, Ranger,
   Bard, Druid, Sorcerer, Warlock. A stage gives the class:
   - its features on the card for levels 1 to 20, from the SRD 5.2.1 class table, and its one
     subclass there (`apps/table/src/player/classes/<class>.ts`);
   - three builds (`scripts/table-packs/hero-builds.ts`) and what the class gives whatever the
     build — hit die, saving throws, whether it casts (`CLASS`);
   - its place in the count of a fight (`fight-balance.ts` `heroDamage`);
   - its heroes: one in each book that can give one.
2. **A hero takes a new class from a class the book has two of** (`ORIGIN`; a Barbarian from a
   Fighter), so a book keeps a hero of each class it had. Not a hero of the book's smallest party:
   the heroes a table of three or four is offered first stay the four trades, and a new class is
   picked in «Кто играет» or comes with a larger table. Among the others the hero whose
   description calls for the class most, the later in the book's order among equals
   (`convert`; `node scripts/hero-builds/cli.ts --class <id>`). The choice is written beside the
   editions and is the place to say otherwise.
3. **The build makes the class**: a build of another class changes the sheet's class, saving
   throws and hit points, and takes the spells where the new class has none. The edition's own
   sheet is not rewritten.
4. **A book without arms names a class's features in its own tone** (`sheet.plain`, set by the
   builder): the rules are the same, the words are not — a Barbarian's «Ярость» is «Напор» there,
   «Бешенство» is «Разгон». The class and subclass keep their names: they are the rules'.
5. **The Barbarian** (this stage): Rage with its uses and damage by the table, Danger Sense,
   Reckless Attack, Primal Knowledge, Feral Instinct, Instinctive Pounce, Brutal Strike with its
   later effects, Relentless Rage, Persistent Rage, Indomitable Might; the Path of the Berserker's
   Frenzy, Mindless Rage, Retaliation and Intimidating Presence. Unarmored Defense is in the
   build's armour class (10 + Dexterity + Constitution, a shield on top), the Extra Attack and
   Fast Movement in the sheet at the fifth level. A d12 for hit points.

6. **The Monk** (Stage 1633): Martial Arts — the bare hand and a Monk's weapons strike on
   Dexterity with the class's die, in the hero's attacks (`sheet.ts` `weaponRoll`); focus points,
   one a level, with the Flurry of Blows, Patient Defense and Step of the Wind; Uncanny
   Metabolism, Deflect Attacks, Slow Fall, Stunning Strike and the later features; the Warrior of
   the Open Hand's technique, Wholeness of Body, Fleet Step and Quivering Palm. Unarmored Defense
   by Wisdom and no shield, ten feet of speed in the build and more by the table, a second attack
   at the fifth level. Taken from a Rogue.
7. **Classes taken from one class share its heroes.** A book has one spare hero of a class, and
   the Rogue's goes to a Monk, a Bard or a Ranger: a class takes its hero where the description
   calls for it, and otherwise in a share of the books (`--share`), leaving the rest.

8. **The Paladin** (Stage 1634): Lay on Hands as a store of five hit points a level, marked in
   fives; the Paladin's Smite; the Channel Divinity with Divine Sense and, from the ninth level,
   Abjure Foes; the Faithful Steed; the Auras of Protection and Courage; Radiant Strikes; the Oath
   of Devotion's Sacred Weapon, Aura of Devotion, Smite of Protection and Holy Nimbus. Heavy armour
   and a shield in the builds, a second attack at the fifth level. Taken from a Cleric, sharing
   the books with the Druid.
9. **A class that casts brings its spells** (`player/spells-more.ts`): the spells the first four
   classes did not have, and the class's set by level beside the two a build names. The build
   gives the hero the class's slots at its level and its casting ability — unless none of the
   book's own heroes casts a spell: a world without magic stays without it, and a Paladin there
   has the hands and the auras but no slots.

10. **The Ranger** (Stage 1635): the Favored Enemy — «Метка охотника» always prepared and cast
    without a slot by the table, with its die and what the later levels add to it; Roving,
    Tireless, Nature's Veil, Feral Senses; the Hunter's Lore, Prey (the Colossus Slayer),
    Defensive Tactics and Superior Defense — the first of each of the Hunter's choices. Deft
    Explorer's expertise is in the build's skills; the speed of Roving comes at the sixth level.
    Three spells the card lacked. Taken from a Rogue, sharing the books with the Monk and the Bard;
    each class draws its own lot, so two do not pass over the same books.
11. **The Bard** (Stage 1636): the Bardic Inspiration — as many as the hero's Charisma, the die
    of its level, any rest from the fifth level; Jack of All Trades, which the sheet's own sums
    count (`sheet.ts`: a skill without proficiency, and the initiative); Countercharm, Magical
    Secrets, Words of Creation; the College of Lore's Cutting Words, Magical Discoveries and
    Peerless Skill. A full caster on Charisma: four spells the card lacked, and of the spells
    Magical Discoveries lets a Bard choose the card takes «Огненный шар» and «Контрзаклинание».
    Six skills in the builds — the class's three and the College's three — two by Expertise.
    Taken from a Rogue: the spare Rogues the Monk and the Ranger left, with no share held back.
12. **The Druid** (Stage 1637): the Wild Shape with its uses, the beast it may be and the hours
    by the table, Wild Companion, Wild Resurgence, the Elemental Fury — of its two the card takes
    Potent Spellcasting and counts it in a cantrip's roll (`potentSpellcasting`) — and the
    Archdruid; the Circle of the Land's spells, Land's Aid, Natural Recovery, Nature's Ward and
    Nature's Sanctuary — of the four lands the card takes the temperate one. A full caster on
    Wisdom: six spells the card lacked. Taken from a Cleric, the ones the Paladin left.
13. **A class that is its magic stays out of a world without it** (`CLASS.magicOnly`): no hero
    takes the Druid's class in a book whose heroes cast nothing. A Paladin and a Bard have what
    to do there without spells; a Druid has not.
14. **The Sorcerer** (Stage 1638): the Innate Sorcery with what the seventh and the twentieth
    levels add to it; the Font of Magic — as many Sorcery Points as levels, marked on the card,
    with what a slot costs and the Sorcerous Restoration; the Metamagic — of its ten options the
    card takes two at the second level, two at the tenth and two at the seventeenth; the Draconic
    Sorcery's Resilience, spells, Elemental Affinity, Dragon Wings and Dragon Companion. The
    Draconic Resilience is in the sheet: a hit point a level from the third (`draconicHp` in
    `levels.ts`, for the build, the level and the count of a fight), and Charisma beside
    Dexterity in the armour class (the build's `unarmored`). Five spells the card lacked. Taken
    from a Wizard, in a share of the books: the rest are the Warlock's.
15. **The Warlock** (Stage 1639): the Pact Magic — slots of one circle (`levels.ts`), back after a
    Short Rest (`hero-state.ts`), and the spells panel and the rest's sheet say so; the Eldritch
    Invocations — a player's choice, of which the card takes one for each the table gives and
    counts the Agonizing Blast in the blast's roll; Magical Cunning, Contact Patron, the Mystic
    Arcanum; the Fiend Patron's Blessing, spells, Own Luck, Resilience and Hurl Through Hell. The
    blast grows in beams, not in dice. Six spells the card lacked. Taken from a Wizard, the ones
    the Sorcerer left.
16. **A patron who is a fiend is for a book of twelve and older** (`CLASS.fromAge`): the SRD has
    no other patron, and a book written for the youngest takes no Warlock. In a book without arms
    the patron's features are named without the Dark One. _Amended by ADR 0113: a book of any
    age; and the Bard and the Druid are given widely._

## Consequences

- 40 books have a Barbarian, 31 a Paladin (25 with spells, six in books without magic), 20 a
  Monk, 16 a Ranger, nine a Bard (seven with spells), six a Druid, 13 a Sorcerer, 16 a Warlock. The Barbarians were taken before the classes shared and keep the Fighters' spare heroes:
  the Ranger is taken from a Rogue.
- Thirteen books have no Barbarian: three have four heroes and the others one Fighter, or all of
  them in the smallest party.
- A hero's portrait and description were written for a Fighter; a Barbarian without armour may
  not look it. The file beside the editions is where a hero is given back.
- A table that played a hero as a Fighter finds a Barbarian after the new pack: its card keeps
  its hit points and marks, and gets the new sheet and features.
- The class's Weapon Mastery and its choice of skills at the third level are left out, as the
  first four classes' choices are.
