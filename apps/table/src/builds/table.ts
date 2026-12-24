/**
 * The table of a hero's builds (offline Stages 1631–1633, ADRs 0102 and 0105): the armour a build
 * may wear, what a class gives whatever the build, and the builds of the first four classes. The
 * builds of the classes added since are in `classes.ts`; what is done with a build —
 * the sheet, the gear, the choice — in `builds.ts` (offline Stage 1680: moved from `scripts/table-packs/` into the client, which applies a class chosen at the table).
 */
export type Ability = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
export type Abilities = Readonly<Record<Ability, number>>;

export interface Armor {
  /** What it adds to: `base + Dexterity (at most `dex`, or all of it when null)`. */
  readonly base: number;
  readonly dex: number | null;
  readonly name: string;
  /** Its name in a book without arms, and what it is like. */
  readonly plain: string;
  readonly like: string;
  /** The picture in the product's kit (`campaigns/interface/kit`). */
  readonly art: string;
}

export const ARMOR: Readonly<Record<string, Armor>> = {
  leather: {
    base: 11,
    dex: null,
    name: 'Кожаный доспех',
    plain: 'Плотная дорожная одежда',
    like: 'лёгкий доспех',
    art: 'items/traveller-jerkin',
  },
  'studded-leather': {
    base: 12,
    dex: null,
    name: 'Проклёпанный кожаный доспех',
    plain: 'Одежда с жёсткими вставками',
    like: 'лёгкий доспех',
    art: 'items/ravenford-brigandine',
  },
  'chain-shirt': {
    base: 13,
    dex: 2,
    name: 'Кольчужная рубаха',
    plain: 'Стёганая рабочая куртка',
    like: 'средний доспех',
    art: 'items/quilted-gambeson',
  },
  'scale-mail': {
    base: 14,
    dex: 2,
    name: 'Чешуйчатый доспех',
    plain: 'Усиленная рабочая куртка',
    like: 'средний доспех',
    art: 'items/ravenford-brigandine',
  },
  'chain-mail': {
    base: 16,
    dex: 0,
    name: 'Кольчуга',
    plain: 'Тяжёлая защитная одежда',
    like: 'тяжёлый доспех',
    art: 'items/watchman-mail',
  },
};

export const SHIELD = { bonus: 2, name: 'Щит', art: 'items/stag-shield' } as const;

export interface Build {
  readonly classId:
    | 'fighter'
    | 'rogue'
    | 'cleric'
    | 'wizard'
    | 'barbarian'
    | 'monk'
    | 'paladin'
    | 'ranger'
    | 'bard'
    | 'druid'
    | 'sorcerer'
    | 'warlock';
  readonly abilities: Abilities;
  readonly skills: readonly string[];
  readonly expertise?: readonly string[];
  readonly armor: string | null;
  /** Unarmored Defense: this ability's modifier beside Dexterity's, with no armour on. */
  readonly unarmored?: Ability;
  readonly shield: boolean;
  readonly weapons: readonly string[];
  /** The spells a hero of a spellcasting class has by the build; the card adds the class's set. */
  readonly spells?: readonly string[];
  /** Words of a hero's description that call for this build (lower case, stems). */
  readonly signs: readonly string[];
}

export const a = (
  str: number,
  dex: number,
  con: number,
  int: number,
  wis: number,
  cha: number,
) => ({
  str,
  dex,
  con,
  int,
  wis,
  cha,
});

/** Three builds a class, the first the one its heroes had before. */
export const FIRST_FOUR: Readonly<Record<string, Build>> = {
  'fighter-defender': {
    classId: 'fighter',
    abilities: a(16, 12, 16, 10, 12, 10),
    skills: ['athletics', 'perception', 'survival'],
    armor: 'chain-mail',
    shield: true,
    weapons: ['longsword', 'handaxe'],
    signs: ['щит', 'защитни', 'страж'],
  },
  'fighter-striker': {
    classId: 'fighter',
    abilities: a(16, 13, 15, 10, 10, 12),
    skills: ['athletics', 'intimidation', 'insight'],
    armor: 'chain-mail',
    shield: false,
    weapons: ['warhammer', 'handaxe'],
    signs: ['молот', 'топор', 'секир', 'кузн', 'силач', 'широкоплеч'],
  },
  'fighter-marksman': {
    classId: 'fighter',
    abilities: a(12, 16, 15, 10, 13, 10),
    skills: ['acrobatics', 'perception', 'survival'],
    armor: 'studded-leather',
    shield: false,
    weapons: ['longbow', 'shortsword'],
    signs: ['лук', 'арбалет', 'стрел', 'охотни', 'следопыт', 'разведчи', 'гарпун'],
  },
  'rogue-duelist': {
    classId: 'rogue',
    abilities: a(10, 16, 14, 14, 12, 12),
    skills: ['investigation', 'stealth', 'sleight-of-hand', 'acrobatics'],
    expertise: ['investigation', 'stealth'],
    armor: 'leather',
    shield: false,
    weapons: ['rapier', 'shortbow'],
    signs: ['рапир', 'шпаг', 'акробат', 'ловк'],
  },
  'rogue-scout': {
    classId: 'rogue',
    abilities: a(10, 16, 14, 12, 14, 10),
    skills: ['perception', 'stealth', 'survival', 'acrobatics'],
    expertise: ['perception', 'stealth'],
    armor: 'leather',
    shield: false,
    weapons: ['shortsword', 'shortbow'],
    signs: ['следопыт', 'разведчи', 'проводни', 'охотни', 'искател', 'путни'],
  },
  'rogue-charmer': {
    classId: 'rogue',
    abilities: a(8, 16, 14, 12, 12, 14),
    skills: ['deception', 'persuasion', 'insight', 'stealth'],
    expertise: ['deception', 'persuasion'],
    armor: 'leather',
    shield: false,
    weapons: ['dagger', 'light-crossbow'],
    signs: ['торгов', 'делец', 'актёр', 'актрис', 'переговор', 'рассказ', 'улыбк'],
  },
  'cleric-healer': {
    classId: 'cleric',
    abilities: a(12, 12, 14, 10, 16, 14),
    skills: ['insight', 'medicine', 'persuasion', 'nature'],
    armor: 'chain-shirt',
    shield: true,
    weapons: ['mace'],
    spells: ['healing-word', 'detect-magic'],
    signs: ['целител', 'лекар', 'медик', 'знахар', 'травни'],
  },
  'cleric-guardian': {
    classId: 'cleric',
    abilities: a(14, 10, 15, 10, 16, 12),
    skills: ['athletics', 'insight', 'religion', 'medicine'],
    armor: 'scale-mail',
    shield: true,
    weapons: ['warhammer'],
    spells: ['healing-word', 'detect-magic'],
    signs: ['щит', 'кольчуг', 'страж', 'хранител', 'защитни'],
  },
  'cleric-pilgrim': {
    classId: 'cleric',
    abilities: a(10, 14, 14, 12, 16, 10),
    skills: ['history', 'insight', 'medicine', 'survival'],
    armor: 'chain-shirt',
    shield: false,
    weapons: ['quarterstaff'],
    spells: ['healing-word', 'detect-magic'],
    signs: ['посох', 'странни', 'паломни', 'путни', 'дорожн'],
  },
  'wizard-scholar': {
    classId: 'wizard',
    abilities: a(8, 14, 14, 16, 12, 12),
    skills: ['arcana', 'investigation', 'history'],
    armor: null,
    shield: false,
    weapons: ['quarterstaff'],
    spells: ['detect-magic', 'misty-step'],
    signs: ['книг', 'учён', 'тетрад', 'библиот', 'архив'],
  },
  'wizard-artificer': {
    classId: 'wizard',
    abilities: a(8, 15, 15, 16, 12, 10),
    skills: ['arcana', 'investigation', 'sleight-of-hand'],
    armor: null,
    shield: false,
    weapons: ['dagger', 'light-crossbow'],
    spells: ['detect-magic', 'misty-step'],
    signs: ['линз', 'прибор', 'механ', 'мастерск', 'шестер', 'инструмент', 'оптич'],
  },
  'wizard-sage': {
    classId: 'wizard',
    abilities: a(8, 13, 14, 16, 14, 11),
    skills: ['arcana', 'nature', 'insight'],
    armor: null,
    shield: false,
    weapons: ['quarterstaff'],
    spells: ['detect-magic', 'misty-step'],
    signs: ['звёзд', 'трав', 'погод', 'ветер', 'сад', 'лес', 'наблюдат'],
  },
};

/** What a class gives whatever the build: its hit die and saving throws; whether it casts spells. */
export const CLASS: Readonly<
  Record<
    Build['classId'],
    {
      readonly die: number;
      readonly saves: readonly Ability[];
      readonly caster: boolean;
      /** The ability a spellcasting class casts with. */
      readonly casting?: Ability;
      /** Whether a hero of the class may carry a shield at all. */
      readonly shields: boolean;
      /** Feet the class adds to the speed at the level the books begin at. */
      readonly speed?: number;
      /** A class that is its magic: no hero takes it in a book whose heroes cast nothing. */
      readonly magicOnly?: true;
      /** What a hero of the class carries in a book without arms, where others keep their own. */
      readonly weapons?: readonly string[];
      /**
       * The words of a trade that call a hero to the class (owner 2026-12-10, «Добавить
       * широко»): regular expressions, each matched at a word's start, stricter than the builds'
       * signs, which tell a build of the class from another and take «разноцветный» for a flower.
       */
      readonly calls?: readonly string[];
    }
  >
> = {
  fighter: { die: 10, saves: ['str', 'con'], caster: false, shields: true },
  rogue: { die: 8, saves: ['dex', 'int'], caster: false, shields: false },
  cleric: { die: 8, saves: ['wis', 'cha'], caster: true, casting: 'wis', shields: true },
  wizard: { die: 6, saves: ['int', 'wis'], caster: true, casting: 'int', shields: false },
  barbarian: { die: 12, saves: ['str', 'con'], caster: false, shields: true },
  paladin: { die: 10, saves: ['wis', 'cha'], caster: true, casting: 'cha', shields: true },
  ranger: { die: 10, saves: ['str', 'dex'], caster: true, casting: 'wis', shields: true },
  bard: {
    die: 8,
    saves: ['dex', 'cha'],
    caster: true,
    casting: 'cha',
    shields: false,
    calls: [
      'пев(?:ец|ца|цу|цом|иц|ч|уч)',
      'пес(?:н|ен)',
      'напев',
      'поёт',
      'поющ',
      'музык',
      'лютн',
      'скрип(?:к|ач)',
      'флейт',
      'струн',
      'барабан',
      'ритм',
      'акт(?:ёр|ер|рис)',
      'артист',
      'сценическ',
      'репетиц',
      'театр',
      'глашата',
      'сказител',
      'рассказчи',
      'исполнител',
      'менестрел',
      'бард',
      'поэт',
      'стихотвор',
      'шут',
      'хор(?:а|у|ом|е|ист[а-яё]*)?(?![а-яё])',
    ],
  },
  druid: {
    die: 8,
    saves: ['int', 'wis'],
    caster: true,
    casting: 'wis',
    shields: true,
    magicOnly: true,
    weapons: ['quarterstaff'],
    calls: [
      'трав',
      'лес(?:[ауеоы]|ам|ами|ах|ом|н[а-яё]*)?(?![а-яё])',
      'рощ',
      'садов(?:ник|ниц|од)',
      'огород',
      'семен',
      'семян',
      'рост(?:ок|к)',
      'кор(?:ень|н[еияю])',
      'гриб',
      'мох',
      'мха',
      'мхов',
      'цвет(?:ы|ов|ам|ами|ах|очн[а-яё]*|ник[а-яё]*)(?![а-яё])',
      'звер',
      'птиц',
      'пчел',
      'пасе[кч]',
      'пастух',
      'пастуш',
      'егер',
      'ветромер',
      'знахар',
      'друид',
    ],
  },
  sorcerer: {
    die: 6,
    saves: ['con', 'cha'],
    caster: true,
    casting: 'cha',
    shields: false,
    magicOnly: true,
  },
  warlock: {
    die: 8,
    saves: ['wis', 'cha'],
    caster: true,
    casting: 'cha',
    shields: false,
    magicOnly: true,
  },
  monk: {
    die: 8,
    saves: ['str', 'dex'],
    caster: false,
    shields: false,
    speed: 10,
    weapons: ['unarmed', 'quarterstaff'],
  },
};
/** The class a hero of a new class is taken from: one the book has two of. */
export const ORIGIN: Readonly<Partial<Record<Build['classId'], Build['classId']>>> = {
  barbarian: 'fighter',
  monk: 'rogue',
  paladin: 'cleric',
  ranger: 'rogue',
  bard: 'rogue',
  druid: 'cleric',
  sorcerer: 'wizard',
  warlock: 'wizard',
};
