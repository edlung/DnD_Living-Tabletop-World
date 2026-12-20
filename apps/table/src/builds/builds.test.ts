import { describe, expect, it } from 'vitest';

import { SKILLS, WEAPONS } from '../words.ts';
import {
  ARMOR,
  BUILDS,
  CLASS,
  armorClass,
  bearsArms,
  chooseBuilds,
  convert,
  gearOf,
  sheetWith,
} from './builds.ts';

const sheet = (classId: string, level = 3) => ({
  classes: [{ classId, level }],
  abilities: { str: 16, dex: 12, con: 16, int: 10, wis: 12, cha: 10 },
  hitPoints: { max: 31, current: 31 },
  armorClass: 11,
  skills: { proficient: ['athletics'], expertise: [] as string[] },
  weapons: ['longsword', 'handaxe'],
  savingThrows: ['str', 'con'],
});

describe('a hero’s build', () => {
  it('knows every weapon, armour and skill it names', () => {
    for (const [id, build] of Object.entries(BUILDS)) {
      for (const weapon of build.weapons) expect(WEAPONS[weapon], `${id}: ${weapon}`).toBeDefined();
      for (const skill of [...build.skills, ...(build.expertise ?? [])])
        expect(SKILLS[skill], `${id}: ${skill}`).toBeDefined();
      if (build.armor) expect(ARMOR[build.armor], id).toBeDefined();
      expect(build.expertise?.every((skill) => build.skills.includes(skill)) ?? true).toBe(true);
      // The six abilities: no more than the editions' own sheets had (76 to 78).
      const total = Object.values(build.abilities).reduce((sum, n) => sum + n, 0);
      expect(total, id).toBeLessThanOrEqual(78);
      expect(total, id).toBeGreaterThanOrEqual(74);
      expect(Math.max(...Object.values(build.abilities)), id).toBeLessThanOrEqual(16);
    }
  });

  it('gives each class three builds, and a class its armour', () => {
    for (const classId of [
      'fighter',
      'rogue',
      'cleric',
      'wizard',
      'barbarian',
      'monk',
      'paladin',
      'ranger',
      'bard',
      'druid',
      'sorcerer',
      'warlock',
    ])
      expect(Object.values(BUILDS).filter((b) => b.classId === classId)).toHaveLength(3);
    const wears = (classId: string) =>
      new Set(
        Object.values(BUILDS)
          .filter((b) => b.classId === classId)
          .map((b) => b.armor),
      );
    expect([...wears('wizard')]).toEqual([null]);
    expect([...wears('sorcerer')]).toEqual([null]);
    expect([...wears('rogue')]).toEqual(['leather']);
    expect(
      Object.values(BUILDS)
        .filter((b) => b.shield)
        .map((b) => b.classId),
    ).toEqual([
      'fighter',
      'cleric',
      'cleric',
      'barbarian',
      'paladin',
      'paladin',
      'ranger',
      'druid',
    ]);
    // A Barbarian wears none: Constitution stands beside Dexterity.
    expect([...wears('barbarian')]).toEqual([null]);
  });

  it('counts armour class by the rules', () => {
    const ac = (id: string, shield?: boolean) => {
      const build = BUILDS[id];
      return build ? armorClass(build, shield ?? build.shield) : 0;
    };
    // Chain mail takes no Dexterity; a shield adds two.
    expect(ac('fighter-defender')).toBe(18);
    expect(ac('fighter-striker')).toBe(16);
    // Studded leather takes all of it.
    expect(ac('fighter-marksman')).toBe(15);
    expect(ac('rogue-duelist')).toBe(14);
    // A chain shirt takes Dexterity up to two.
    expect(ac('cleric-healer')).toBe(16);
    expect(ac('cleric-healer', false)).toBe(14);
    expect(ac('cleric-pilgrim')).toBe(15);
    expect(ac('cleric-guardian')).toBe(16);
    expect(ac('wizard-scholar')).toBe(12);
    expect(ac('wizard-sage')).toBe(11);
    // Unarmored Defense: 10 + Dexterity + Constitution, and a shield on top.
    expect(ac('barbarian-berserker')).toBe(15);
    expect(ac('barbarian-bulwark')).toBe(16);
    expect(ac('barbarian-wanderer')).toBe(14);
    // A Monk's: 10 + Dexterity + Wisdom, and never a shield.
    expect(ac('monk-open-hand')).toBe(16);
    expect(ac('monk-wanderer')).toBe(15);
    expect(ac('monk-sage')).toBe(16);
    // A Paladin's chain mail and shield.
    expect(ac('paladin-guardian')).toBe(18);
    expect(ac('paladin-avenger')).toBe(16);
    expect(ac('paladin-herald')).toBe(17);
    // A Ranger's studded leather, or a chain shirt and a shield.
    expect(ac('ranger-archer')).toBe(15);
    expect(ac('ranger-skirmisher')).toBe(15);
    expect(ac('ranger-warden')).toBe(17);
    // A Bard's leather, or studded leather.
    expect(ac('bard-minstrel')).toBe(13);
    expect(ac('bard-storyteller')).toBe(13);
    expect(ac('bard-envoy')).toBe(14);
    // A Druid's leather and a wooden shield, or leather alone.
    expect(ac('druid-keeper')).toBe(15);
    expect(ac('druid-shepherd')).toBe(13);
    expect(ac('druid-stormcaller')).toBe(14);
    // A Draconic Sorcerer's scales: 10 + Dexterity + Charisma.
    expect(ac('sorcerer-flame')).toBe(15);
    expect(ac('sorcerer-storm')).toBe(15);
    expect(ac('sorcerer-charmer')).toBe(14);
    // A Warlock's leather, or studded leather.
    expect(ac('warlock-hexer')).toBe(13);
    expect(ac('warlock-seeker')).toBe(13);
    expect(ac('warlock-emissary')).toBe(14);
  });
});

describe('the sheet a build makes', () => {
  it('lays the build over the edition’s sheet', () => {
    const made = sheetWith(sheet('fighter'), { build: 'fighter-striker' });
    expect(made).toMatchObject({
      armorClass: 16,
      // d10 at the first level, six a level after, Constitution +2 a level.
      hitPoints: { max: 28, current: 28 },
      weapons: ['warhammer', 'handaxe'],
      skills: { proficient: ['athletics', 'intimidation', 'insight'], expertise: [] },
      savingThrows: ['str', 'con'],
    });
    // A wizard of the fifth level: d6, four a level after, Constitution +2.
    expect(sheetWith(sheet('wizard', 5), { build: 'wizard-scholar' }).hitPoints.max).toBe(32);
  });

  it('keeps the hero’s own weapons and shield where the entry says so', () => {
    const made = sheetWith(sheet('cleric'), {
      build: 'cleric-healer',
      shield: false,
      weapons: ['quarterstaff'],
    });
    expect(made).toMatchObject({ armorClass: 14, weapons: ['quarterstaff'] });
  });

  it('leaves the sheet as it was for no build or an unknown one', () => {
    const own = sheet('fighter');
    expect(sheetWith(own, undefined)).toBe(own);
    expect(sheetWith(own, { build: 'fighter-dragon' })).toBe(own);
  });

  it('makes a hero another class when the build is another class’s', () => {
    const caster = {
      ...sheet('fighter'),
      spellSlots: { max: [4, 2, 0, 0, 0, 0, 0, 0, 0], expended: [1, 0, 0, 0, 0, 0, 0, 0, 0] },
      spellcasting: [{ source: 'cleric', ability: 'wis', spells: ['bless'] }],
    };
    const made = sheetWith(caster, { build: 'barbarian-berserker' }, true);
    expect(made).toMatchObject({
      classes: [{ classId: 'barbarian', level: 3 }],
      savingThrows: ['str', 'con'],
      // d12 at the first level, seven a level after, Constitution +3 a level.
      hitPoints: { max: 35, current: 35 },
      armorClass: 15,
      weapons: ['battleaxe', 'handaxe'],
      spellSlots: { max: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
      spellcasting: [],
      plain: true,
    });
    // A book of arms says nothing of plainness.
    expect(sheetWith(sheet('fighter'), { build: 'fighter-striker' })).not.toHaveProperty('plain');
  });
});

describe('the armour among a hero’s things', () => {
  it('is named by the book: arms where the heroes bear them, plain clothes where not', () => {
    expect(gearOf({ build: 'fighter-defender' }, false)).toEqual([
      {
        key: 'gear-armor',
        name: 'Кольчуга',
        description: 'Тяжёлый доспех: КД 16.',
        art: 'items/watchman-mail',
      },
      {
        key: 'gear-shield',
        name: 'Щит',
        description: 'КД +2, пока щит в руке.',
        art: 'items/stag-shield',
      },
    ]);
    expect(gearOf({ build: 'rogue-scout' }, true)).toEqual([
      {
        key: 'gear-armor',
        name: 'Плотная дорожная одежда',
        description: 'Защищает как лёгкий доспех: КД 11 + Ловкость.',
        art: 'items/traveller-jerkin',
      },
    ]);
    expect(gearOf({ build: 'cleric-healer', shield: false }, true).map((g) => g.name)).toEqual([
      'Стёганая рабочая куртка',
    ]);
    expect(gearOf({ build: 'wizard-sage' }, false)).toEqual([]);
    expect(gearOf(undefined, false)).toEqual([]);
  });
});

describe('builds chosen for a book’s heroes', () => {
  const hero = (key: string, classId: string, description: string, weapons = ['quarterstaff']) => ({
    key,
    classId,
    description,
    weapons,
  });

  it('tells a book of arms from one without', () => {
    expect(bearsArms(['Круглый щит и меч.', 'Короткий лук за спиной.', 'Тетрадь.'])).toBe(true);
    expect(bearsArms(['Круглый щит с листом.', 'Высокий каблук.', 'Тетрадь и очки.'])).toBe(false);
  });

  it('follows the description, and gives no build twice to heroes of one class', () => {
    const chosen = chooseBuilds([
      hero('a', 'fighter', 'Охотница с длинным луком и ножом.'),
      hero('b', 'fighter', 'Кузнец с тяжёлым молотом и мечом.'),
      hero('c', 'fighter', 'Высокий воин в плаще.'),
      hero('d', 'fighter', 'Четвёртый воин.'),
      hero('e', 'cleric', 'Жрица с посохом странницы.'),
      hero('f', 'wizard', 'Маг с линзой и приборами.'),
      hero('g', 'artificer', 'Механик.'),
    ]);
    expect(chosen).toEqual({
      a: { build: 'fighter-marksman' },
      b: { build: 'fighter-striker' },
      c: { build: 'fighter-defender' },
      // A fourth of the class begins the round again.
      d: { build: 'fighter-defender' },
      e: { build: 'cleric-pilgrim' },
      f: { build: 'wizard-artificer' },
    });
  });

  it('keeps the weapons of a book without arms, and a shield only where one is described', () => {
    const chosen = chooseBuilds([
      hero('a', 'fighter', 'Плотное пальто и трость. Организатор артели.', ['quarterstaff']),
      hero('b', 'fighter', 'Дворф с круглым щитом и улыбкой.', ['longsword', 'handaxe']),
      hero('c', 'cleric', 'Тёмный шарф и нотная тетрадь.', ['quarterstaff']),
    ]);
    expect(chosen).toEqual({
      a: { build: 'fighter-striker', weapons: ['quarterstaff'] },
      b: { build: 'fighter-defender', weapons: ['longsword', 'handaxe'] },
      c: { build: 'cleric-healer', shield: false, weapons: ['quarterstaff'] },
    });
  });
});

describe('the hero of a book who takes a new class', () => {
  const hero = (key: string, classId: string, description: string, weapons = ['longsword']) => ({
    key,
    classId,
    description,
    weapons,
  });
  const book = [
    hero('a', 'fighter', 'Воин с круглым щитом и мечом.'),
    hero('b', 'rogue', 'Плут с кинжалом.'),
    hero('c', 'fighter', 'Тихий писарь при мече.'),
    hero('d', 'fighter', 'Широкоплечий кузнец с молотом.'),
  ];

  it('is the one of the class it is taken from whose description calls for it most', () => {
    expect(convert(book, 'barbarian', ['a', 'b'])).toEqual({
      key: 'd',
      choice: { build: 'barbarian-berserker' },
    });
  });

  it('is never of the book’s smallest party, and the later among equals', () => {
    // The smith is of the smallest party: the one with a shield fits the class next best.
    expect(convert(book, 'barbarian', ['d', 'b'])).toEqual({
      key: 'a',
      choice: { build: 'barbarian-bulwark' },
    });
    const even = [
      hero('a', 'fighter', 'Первый.'),
      hero('b', 'fighter', 'Второй.'),
      hero('c', 'fighter', 'Третий.'),
    ];
    expect(convert(even, 'barbarian', ['a'])?.key).toBe('c');
  });

  it('is nobody when the book has one of that class, or all of them in its smallest party', () => {
    expect(convert(book.slice(0, 2), 'barbarian', [])).toBeNull();
    expect(convert(book, 'barbarian', ['a', 'c', 'd'])).toBeNull();
    expect(convert(book, 'fighter', [])).toBeNull();
  });

  it('makes a Monk of a rogue: bare hands, ten feet faster, no shield even where one is drawn', () => {
    const rogues = [
      hero('a', 'rogue', 'Тихий плут в сером плаще.', ['rapier', 'shortbow']),
      hero('b', 'rogue', 'Акробатка с круглым щитом за спиной.', ['rapier', 'shortbow']),
    ];
    const change = convert(rogues, 'monk', ['a']);
    // A book without arms: a Monk's hands and a staff in place of the edition's rapier.
    expect(change).toEqual({
      key: 'b',
      choice: { build: 'monk-open-hand', weapons: ['unarmed', 'quarterstaff'] },
    });
    const made = sheetWith({ ...sheet('rogue'), speedFt: 30 }, change?.choice, true);
    expect(made).toMatchObject({
      classes: [{ classId: 'monk', level: 3 }],
      savingThrows: ['str', 'dex'],
      speedFt: 40,
      armorClass: 16,
      hitPoints: { max: 24 },
      weapons: ['unarmed', 'quarterstaff'],
    });
  });

  it('makes a Paladin of a cleric with a half-caster’s slots — and none in a world without magic', () => {
    const cleric = {
      ...sheet('cleric'),
      spellSlots: { max: [4, 2, 0, 0, 0, 0, 0, 0, 0], expended: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
      spellcasting: [{ source: 'cleric', ability: 'wis', spells: ['healing-word'] }],
    };
    const made = sheetWith(cleric, { build: 'paladin-guardian' });
    expect(made).toMatchObject({
      classes: [{ classId: 'paladin', level: 3 }],
      savingThrows: ['wis', 'cha'],
      armorClass: 18,
      // d10 at the first level, six a level after, Constitution +2 a level.
      hitPoints: { max: 28 },
      spellSlots: { max: [3, 0, 0, 0, 0, 0, 0, 0, 0] },
      spellcasting: [{ source: 'paladin', ability: 'cha', spells: ['bless', 'shield-of-faith'] }],
    });
    const without = sheetWith(cleric, { build: 'paladin-guardian' }, false, false);
    expect(without).toMatchObject({
      classes: [{ classId: 'paladin', level: 3 }],
      spellSlots: { max: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
      spellcasting: [],
    });
    // A cleric who stays a cleric keeps the spells the edition gave.
    expect(sheetWith(cleric, { build: 'cleric-healer' })).toMatchObject({
      spellSlots: { max: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
      spellcasting: [{ source: 'cleric', spells: ['healing-word'] }],
    });
  });

  it('makes a Bard of a rogue with a full caster’s slots, six skills and two by Expertise', () => {
    const made = sheetWith(sheet('rogue'), { build: 'bard-minstrel' });
    expect(made).toMatchObject({
      classes: [{ classId: 'bard', level: 3 }],
      savingThrows: ['dex', 'cha'],
      armorClass: 13,
      // d8 at the first level, five a level after, Constitution +2 a level.
      hitPoints: { max: 24 },
      spellSlots: { max: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
      spellcasting: [
        { source: 'bard', ability: 'cha', spells: ['vicious-mockery', 'healing-word'] },
      ],
      skills: { expertise: ['performance', 'persuasion'] },
    });
    expect(made.skills.proficient).toHaveLength(6);
    // In a world without magic a Bard inspires and casts nothing.
    expect(sheetWith(sheet('rogue'), { build: 'bard-minstrel' }, true, false)).toMatchObject({
      spellSlots: { max: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
      spellcasting: [],
      plain: true,
    });
  });

  it('makes a Druid of a cleric, a class no book without magic takes', () => {
    const cleric = {
      ...sheet('cleric'),
      spellSlots: { max: [4, 2, 0, 0, 0, 0, 0, 0, 0], expended: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
      spellcasting: [{ source: 'cleric', ability: 'wis', spells: ['healing-word'] }],
    };
    expect(sheetWith(cleric, { build: 'druid-keeper' })).toMatchObject({
      classes: [{ classId: 'druid', level: 3 }],
      savingThrows: ['int', 'wis'],
      armorClass: 15,
      hitPoints: { max: 24 },
      spellSlots: { max: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
      spellcasting: [{ source: 'druid', ability: 'wis', spells: ['starry-wisp', 'cure-wounds'] }],
    });
    expect(CLASS.druid.magicOnly).toBe(true);
    expect(CLASS.paladin.magicOnly).toBeUndefined();
  });

  it('makes a Sorcerer of a wizard with the dragon’s hit points', () => {
    const wizard = {
      ...sheet('wizard'),
      spellSlots: { max: [4, 2, 0, 0, 0, 0, 0, 0, 0], expended: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
      spellcasting: [{ source: 'wizard', ability: 'int', spells: ['fire-bolt'] }],
    };
    expect(sheetWith(wizard, { build: 'sorcerer-flame' })).toMatchObject({
      classes: [{ classId: 'sorcerer', level: 3 }],
      savingThrows: ['con', 'cha'],
      armorClass: 15,
      // d6 at the first level, four a level after, Constitution +2 a level, and three of the dragon's.
      hitPoints: { max: 23 },
      spellSlots: { max: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
      spellcasting: [
        { source: 'sorcerer', ability: 'cha', spells: ['fire-bolt', 'burning-hands'] },
      ],
    });
  });

  it('makes a Warlock of a wizard with the pact’s slots, for a book of twelve and older', () => {
    const wizard = {
      ...sheet('wizard'),
      spellSlots: { max: [4, 2, 0, 0, 0, 0, 0, 0, 0], expended: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
      spellcasting: [{ source: 'wizard', ability: 'int', spells: ['fire-bolt'] }],
    };
    expect(sheetWith(wizard, { build: 'warlock-hexer' })).toMatchObject({
      classes: [{ classId: 'warlock', level: 3 }],
      savingThrows: ['wis', 'cha'],
      armorClass: 13,
      hitPoints: { max: 24 },
      // Two slots, both of the second circle.
      spellSlots: { max: [0, 2, 0, 0, 0, 0, 0, 0, 0] },
      spellcasting: [{ source: 'warlock', ability: 'cha', spells: ['eldritch-blast', 'hex'] }],
    });
    // A book of any age may have a Warlock (owner 2026-12-10, «без ограничений по возрасту»).
    expect(CLASS.warlock).toEqual(expect.objectContaining({ magicOnly: true }));
    expect(Object.keys(CLASS.warlock)).not.toContain('fromAge');
  });

  it('keeps the weapons of a book without arms, and a shield where one is described', () => {
    const civil = [
      hero('a', 'fighter', 'Плотное пальто и трость.', ['quarterstaff']),
      hero('b', 'fighter', 'Рабочий фартук и упрямый взгляд.', ['quarterstaff']),
    ];
    expect(convert(civil, 'barbarian', ['a'])).toEqual({
      key: 'b',
      choice: { build: 'barbarian-bulwark', shield: false, weapons: ['quarterstaff'] },
    });
  });
});
