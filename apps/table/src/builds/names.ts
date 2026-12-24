import type { Build } from './table.ts';

/**
 * The classes and their builds in words for whoever plays for the first time (ADR 0122): what a hero
 * of the class does at the table, and what makes one build another. Shown where a hero of the table's
 * own is made; the rules stand in `table.ts` and `classes.ts`.
 */
export const CLASS_WORDS: Readonly<Record<Build['classId'], string>> = {
  fighter: 'Доспех, оружие, много хитов. Для первого раза проще всего.',
  barbarian: 'Впадает в ярость: бьёт сильнее и почти не замечает ударов.',
  paladin: 'Рыцарь с клятвой. Бьёт светом и лечит касанием рук.',
  ranger: 'Следопыт. Метко стреляет, знает дорогу и зверей.',
  monk: 'Дерётся руками и ногами и быстрее всех на поле.',
  rogue: 'Крадётся, открывает замки и больно бьёт исподтишка.',
  bard: 'Подбадривает своих и сбивает с толку врагов словом и музыкой.',
  cleric: 'Лечит друзей и жжёт врагов священным светом.',
  druid: 'Говорит с природой и сам становится зверем.',
  wizard: 'Знает больше всех заклинаний, но хитов у него меньше всех.',
  sorcerer: 'Магия у него в крови: заклинаний меньше, зато их можно усилить.',
  warlock: 'Заключил договор с кем-то могучим и бьёт мистическим лучом.',
};

export const BUILD_WORDS: Readonly<Record<string, string>> = {
  'fighter-defender': 'щит и меч',
  'fighter-striker': 'тяжёлый молот',
  'fighter-marksman': 'меткий лук',
  'barbarian-berserker': 'большой топор',
  'barbarian-bulwark': 'молот и щит',
  'barbarian-wanderer': 'копьё и дорога',
  'paladin-guardian': 'защитник слабых',
  'paladin-avenger': 'суровый судья',
  'paladin-herald': 'добрый вестник',
  'ranger-archer': 'дальний выстрел',
  'ranger-skirmisher': 'быстрые клинки',
  'ranger-warden': 'хранитель леса',
  'monk-open-hand': 'акробат',
  'monk-wanderer': 'странник',
  'monk-sage': 'спокойный наставник',
  'rogue-duelist': 'фехтовальщик',
  'rogue-scout': 'разведчик',
  'rogue-charmer': 'обаятельный плут',
  'bard-minstrel': 'музыкант',
  'bard-storyteller': 'рассказчик',
  'bard-envoy': 'посланник',
  'cleric-healer': 'целитель',
  'cleric-guardian': 'страж в доспехе',
  'cleric-pilgrim': 'странник с посохом',
  'druid-keeper': 'травы и деревья',
  'druid-shepherd': 'друг зверей',
  'druid-stormcaller': 'ветер и дождь',
  'wizard-scholar': 'книжник',
  'wizard-artificer': 'изобретатель',
  'wizard-sage': 'знаток природы',
  'sorcerer-flame': 'пламя',
  'sorcerer-storm': 'буря',
  'sorcerer-charmer': 'обаяние',
  'warlock-hexer': 'сглаз и тени',
  'warlock-seeker': 'искатель тайн',
  'warlock-emissary': 'верный слуга',
};
