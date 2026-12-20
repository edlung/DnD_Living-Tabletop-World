import { a, type Build } from './table.ts';

/**
 * The builds of the classes beyond the first four (offline Stage 1632 on, ADR 0105), three a
 * class: a class's file on the card is `apps/table/src/player/classes/<class>.ts`.
 */
/** The Barbarian's (offline Stage 1632): no armour, Unarmored Defense by Constitution. */
export const BARBARIAN: Readonly<Record<string, Build>> = {
  'barbarian-berserker': {
    classId: 'barbarian',
    abilities: a(16, 14, 16, 8, 12, 10),
    skills: ['athletics', 'intimidation', 'survival', 'perception'],
    armor: null,
    unarmored: 'con',
    shield: false,
    weapons: ['battleaxe', 'handaxe'],
    signs: ['ярост', 'гнев', 'силач', 'грузчи', 'носильщи', 'широкоплеч', 'кузн', 'молот', 'топор'],
  },
  'barbarian-bulwark': {
    classId: 'barbarian',
    abilities: a(16, 13, 16, 8, 12, 11),
    skills: ['athletics', 'perception', 'insight', 'survival'],
    armor: null,
    unarmored: 'con',
    shield: true,
    weapons: ['warhammer', 'handaxe'],
    signs: ['щит', 'защитни', 'страж', 'телохранител', 'упрям'],
  },
  'barbarian-wanderer': {
    classId: 'barbarian',
    abilities: a(16, 14, 15, 10, 13, 8),
    skills: ['athletics', 'nature', 'survival', 'perception'],
    armor: null,
    unarmored: 'con',
    shield: false,
    weapons: ['spear', 'handaxe'],
    signs: ['горец', 'горн', 'пастух', 'охотни', 'лес', 'звер', 'моряк', 'рыбак', 'копь', 'гарпун'],
  },
};

/** The Monk's (offline Stage 1633): no armour and no shield, Unarmored Defense by Wisdom. */
export const MONK: Readonly<Record<string, Build>> = {
  'monk-open-hand': {
    classId: 'monk',
    abilities: a(10, 16, 14, 10, 16, 10),
    skills: ['acrobatics', 'athletics', 'insight', 'stealth'],
    armor: null,
    unarmored: 'wis',
    shield: false,
    weapons: ['unarmed', 'quarterstaff'],
    signs: ['монах', 'акробат', 'гимнаст', 'танцо', 'циркач', 'жонгл', 'канат', 'ловк', 'бегун'],
  },
  'monk-wanderer': {
    classId: 'monk',
    abilities: a(12, 16, 14, 10, 15, 8),
    skills: ['acrobatics', 'perception', 'survival', 'stealth'],
    armor: null,
    unarmored: 'wis',
    shield: false,
    weapons: ['unarmed', 'spear'],
    signs: [
      'странни',
      'путни',
      'проводни',
      'скалолаз',
      'пастух',
      'моряк',
      'плов',
      'ходок',
      'курьер',
    ],
  },
  'monk-sage': {
    classId: 'monk',
    abilities: a(8, 16, 13, 12, 16, 10),
    skills: ['acrobatics', 'history', 'insight', 'medicine'],
    armor: null,
    unarmored: 'wis',
    shield: false,
    weapons: ['unarmed', 'dagger'],
    signs: ['спокой', 'тих', 'медитац', 'дыхани', 'равновес', 'наставни', 'учител', 'терпел'],
  },
};

/** The Paladin's (offline Stage 1634): heavy armour, Charisma for the spells and the auras. */
export const PALADIN: Readonly<Record<string, Build>> = {
  'paladin-guardian': {
    classId: 'paladin',
    abilities: a(16, 10, 14, 8, 12, 16),
    skills: ['athletics', 'insight', 'persuasion', 'religion'],
    armor: 'chain-mail',
    shield: true,
    weapons: ['longsword', 'handaxe'],
    spells: ['bless', 'shield-of-faith'],
    signs: ['щит', 'клятв', 'страж', 'защитни', 'хранител', 'рыцар', 'обещан'],
  },
  'paladin-avenger': {
    classId: 'paladin',
    abilities: a(16, 12, 14, 10, 10, 15),
    skills: ['athletics', 'intimidation', 'persuasion', 'medicine'],
    armor: 'chain-mail',
    shield: false,
    weapons: ['warhammer', 'handaxe'],
    spells: ['divine-smite', 'cure-wounds'],
    signs: ['молот', 'судь', 'справедлив', 'честь', 'долг', 'закон', 'свидетел'],
  },
  'paladin-herald': {
    classId: 'paladin',
    abilities: a(15, 12, 14, 10, 10, 16),
    skills: ['insight', 'persuasion', 'medicine', 'history'],
    armor: 'scale-mail',
    shield: true,
    weapons: ['mace'],
    spells: ['cure-wounds', 'bless'],
    signs: ['знам', 'голос', 'слово', 'вестни', 'песн', 'служител', 'милосерд', 'утеш'],
  },
};

/** The Ranger's (offline Stage 1635): light or medium armour, Wisdom for the spells. */
export const RANGER: Readonly<Record<string, Build>> = {
  'ranger-archer': {
    classId: 'ranger',
    abilities: a(12, 16, 14, 10, 14, 10),
    skills: ['perception', 'stealth', 'survival', 'nature'],
    expertise: ['survival'],
    armor: 'studded-leather',
    shield: false,
    weapons: ['longbow', 'shortsword'],
    spells: ['hunters-mark', 'cure-wounds'],
    signs: ['лук', 'арбалет', 'стрел', 'охотни', 'следопыт', 'зорк', 'наблюдат'],
  },
  'ranger-skirmisher': {
    classId: 'ranger',
    abilities: a(12, 16, 14, 10, 14, 10),
    skills: ['athletics', 'perception', 'stealth', 'animal-handling'],
    expertise: ['stealth'],
    armor: 'studded-leather',
    shield: false,
    weapons: ['shortsword', 'dagger', 'shortbow'],
    spells: ['hunters-mark', 'entangle'],
    signs: ['разведчи', 'проводни', 'курьер', 'гонец', 'ловк', 'искател', 'сталкер'],
  },
  'ranger-warden': {
    classId: 'ranger',
    abilities: a(14, 14, 14, 10, 14, 10),
    skills: ['nature', 'medicine', 'perception', 'survival'],
    expertise: ['perception'],
    armor: 'chain-shirt',
    shield: true,
    weapons: ['spear', 'shortbow'],
    spells: ['cure-wounds', 'hunters-mark'],
    signs: ['лес', 'звер', 'трав', 'пастух', 'смотрител', 'сторож', 'егер', 'садовни', 'копь'],
  },
};

/**
 * The Bard's (offline Stage 1636): light armour, Charisma for the spells and the inspiration. Six
 * skills — the class's three and the College of Lore's three — and two of them by Expertise.
 */
export const BARD: Readonly<Record<string, Build>> = {
  'bard-minstrel': {
    classId: 'bard',
    abilities: a(8, 14, 14, 10, 12, 16),
    skills: ['performance', 'persuasion', 'insight', 'history', 'acrobatics', 'perception'],
    expertise: ['performance', 'persuasion'],
    armor: 'leather',
    shield: false,
    weapons: ['rapier', 'dagger'],
    spells: ['vicious-mockery', 'healing-word'],
    signs: ['певец', 'певиц', 'песн', 'музык', 'лютн', 'скрипк', 'флейт', 'струн', 'голос', 'поёт'],
  },
  'bard-storyteller': {
    classId: 'bard',
    abilities: a(8, 14, 13, 12, 12, 16),
    skills: ['history', 'persuasion', 'insight', 'investigation', 'arcana', 'perception'],
    expertise: ['history', 'insight'],
    armor: 'leather',
    shield: false,
    weapons: ['dagger', 'light-crossbow'],
    spells: ['vicious-mockery', 'dissonant-whispers'],
    signs: [
      'рассказ',
      'сказител',
      'летопис',
      'истори',
      'байк',
      'слух',
      'газет',
      'репорт',
      'актёр',
      'актрис',
    ],
  },
  'bard-envoy': {
    classId: 'bard',
    abilities: a(10, 14, 14, 10, 10, 16),
    skills: ['persuasion', 'deception', 'insight', 'stealth', 'sleight-of-hand', 'perception'],
    expertise: ['persuasion', 'deception'],
    armor: 'studded-leather',
    shield: false,
    weapons: ['shortsword', 'shortbow'],
    spells: ['healing-word', 'faerie-fire'],
    signs: ['торгов', 'делец', 'переговор', 'улыбк', 'обаян', 'посредни', 'шутни', 'шут', 'язык'],
  },
};

/** The Druid's (offline Stage 1637): light armour, a shield for one, Wisdom for the spells. */
export const DRUID: Readonly<Record<string, Build>> = {
  'druid-keeper': {
    classId: 'druid',
    abilities: a(10, 14, 14, 12, 16, 8),
    skills: ['nature', 'medicine', 'perception', 'survival'],
    armor: 'leather',
    shield: true,
    weapons: ['quarterstaff'],
    spells: ['starry-wisp', 'cure-wounds'],
    signs: ['лес', 'рощ', 'трав', 'сад', 'дерев', 'корн', 'цвет', 'гриб', 'мох', 'семен'],
  },
  'druid-shepherd': {
    classId: 'druid',
    abilities: a(10, 14, 14, 10, 16, 10),
    skills: ['animal-handling', 'nature', 'perception', 'insight'],
    armor: 'leather',
    shield: false,
    weapons: ['spear', 'dagger'],
    spells: ['starry-wisp', 'entangle'],
    signs: ['звер', 'птиц', 'пёс', 'собак', 'кош', 'пастух', 'лошад', 'сокол', 'ворон', 'пчел'],
  },
  'druid-stormcaller': {
    classId: 'druid',
    abilities: a(8, 14, 15, 12, 16, 10),
    skills: ['arcana', 'nature', 'perception', 'survival'],
    armor: 'studded-leather',
    shield: false,
    weapons: ['quarterstaff', 'dagger'],
    spells: ['starry-wisp', 'thunderwave'],
    signs: ['погод', 'ветер', 'ветр', 'бур', 'гроз', 'дожд', 'мор', 'волн', 'рек', 'туман'],
  },
};

/**
 * The Sorcerer's (offline Stage 1638): no armour — the Draconic Resilience stands Charisma beside
 * Dexterity — and Charisma for the spells.
 */
export const SORCERER: Readonly<Record<string, Build>> = {
  'sorcerer-flame': {
    classId: 'sorcerer',
    abilities: a(8, 14, 14, 10, 12, 16),
    skills: ['arcana', 'intimidation', 'persuasion'],
    armor: null,
    unarmored: 'cha',
    shield: false,
    weapons: ['dagger'],
    spells: ['fire-bolt', 'burning-hands'],
    signs: ['плам', 'искр', 'уголь', 'костёр', 'факел', 'дракон', 'ожог', 'огнен'],
  },
  'sorcerer-storm': {
    classId: 'sorcerer',
    abilities: a(8, 14, 15, 10, 12, 16),
    skills: ['arcana', 'insight', 'persuasion'],
    armor: null,
    unarmored: 'cha',
    shield: false,
    weapons: ['quarterstaff', 'dagger'],
    spells: ['ray-of-frost', 'magic-missile'],
    signs: ['гроз', 'молни', 'мороз', 'шторм', 'иней', 'снег', 'лёд', 'льд'],
  },
  'sorcerer-charmer': {
    classId: 'sorcerer',
    abilities: a(8, 13, 14, 12, 12, 16),
    skills: ['deception', 'persuasion', 'insight'],
    armor: null,
    unarmored: 'cha',
    shield: false,
    weapons: ['dagger', 'light-crossbow'],
    spells: ['fire-bolt', 'command'],
    signs: ['обаян', 'врождён', 'наслед', 'с рождения', 'от рождения', 'в крови'],
  },
};

/** The Warlock's (offline Stage 1639): light armour, Charisma for the pact's spells. */
export const WARLOCK: Readonly<Record<string, Build>> = {
  'warlock-hexer': {
    classId: 'warlock',
    abilities: a(8, 14, 14, 12, 10, 16),
    skills: ['arcana', 'deception', 'intimidation'],
    armor: 'leather',
    shield: false,
    weapons: ['dagger', 'light-crossbow'],
    spells: ['eldritch-blast', 'hex'],
    signs: ['прокля', 'сглаз', 'тен', 'шёпот', 'шепч', 'чёрн', 'договор', 'сделк', 'печат'],
  },
  'warlock-seeker': {
    classId: 'warlock',
    abilities: a(8, 14, 13, 14, 10, 16),
    skills: ['arcana', 'history', 'investigation'],
    armor: 'leather',
    shield: false,
    weapons: ['quarterstaff'],
    spells: ['eldritch-blast', 'hellish-rebuke'],
    signs: ['тайн', 'запрет', 'рукопис', 'свит', 'знак', 'символ', 'сон', 'сны', 'виден'],
  },
  'warlock-emissary': {
    classId: 'warlock',
    abilities: a(10, 14, 14, 10, 10, 16),
    skills: ['deception', 'intimidation', 'religion'],
    armor: 'studded-leather',
    shield: false,
    weapons: ['shortsword', 'dagger'],
    spells: ['eldritch-blast', 'command'],
    signs: ['долг', 'клятв', 'слуг', 'посланни', 'хозя', 'покровител', 'кольц', 'амулет', 'метк'],
  },
};
