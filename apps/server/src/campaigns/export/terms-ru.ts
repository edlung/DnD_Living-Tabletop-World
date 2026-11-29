import type { StatBlock } from '@ltw/contracts';

/**
 * The rules' words of a campaign export in Russian (docs/adr/0076-campaign-export.md;
 * docs/CAMPAIGN_TEXT_STANDARD.md §1, the glossary `packages/rules/src/srd/ru/terms.json`), and a
 * stat block written as lines a DM reads in any tool.
 */
export const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
export type Ability = (typeof ABILITIES)[number];

export const ABILITY_RU: Readonly<Record<Ability, string>> = {
  str: 'Сила',
  dex: 'Ловкость',
  con: 'Телосложение',
  int: 'Интеллект',
  wis: 'Мудрость',
  cha: 'Харизма',
};
export const ABILITY_SHORT_RU: Readonly<Record<Ability, string>> = {
  str: 'СИЛ',
  dex: 'ЛОВ',
  con: 'ТЕЛ',
  int: 'ИНТ',
  wis: 'МДР',
  cha: 'ХАР',
};

/** A skill's Russian name and its key in Foundry's dnd5e system. */
export const SKILL_RU: Readonly<Record<string, { readonly ru: string; readonly dnd5e: string }>> = {
  perception: { ru: 'Внимательность', dnd5e: 'prc' },
  investigation: { ru: 'Анализ', dnd5e: 'inv' },
  insight: { ru: 'Проницательность', dnd5e: 'ins' },
  survival: { ru: 'Выживание', dnd5e: 'sur' },
  arcana: { ru: 'Магия', dnd5e: 'arc' },
  stealth: { ru: 'Скрытность', dnd5e: 'ste' },
  athletics: { ru: 'Атлетика', dnd5e: 'ath' },
  acrobatics: { ru: 'Акробатика', dnd5e: 'acr' },
  'sleight-of-hand': { ru: 'Ловкость рук', dnd5e: 'slt' },
  history: { ru: 'История', dnd5e: 'his' },
  nature: { ru: 'Природа', dnd5e: 'nat' },
  religion: { ru: 'Религия', dnd5e: 'rel' },
  'animal-handling': { ru: 'Уход за животными', dnd5e: 'ani' },
  medicine: { ru: 'Медицина', dnd5e: 'med' },
  deception: { ru: 'Обман', dnd5e: 'dec' },
  intimidation: { ru: 'Запугивание', dnd5e: 'itm' },
  performance: { ru: 'Выступление', dnd5e: 'prf' },
  persuasion: { ru: 'Убеждение', dnd5e: 'per' },
};

export const CLASS_RU: Readonly<Record<string, string>> = {
  ranger: 'Следопыт',
  wizard: 'Волшебник',
  fighter: 'Воин',
  rogue: 'Плут',
  cleric: 'Жрец',
  barbarian: 'Варвар',
  bard: 'Бард',
  druid: 'Друид',
  monk: 'Монах',
  paladin: 'Паладин',
  sorcerer: 'Чародей',
  warlock: 'Колдун',
};

/** A size's Russian name and its key in dnd5e. */
export const SIZE_RU: Readonly<Record<string, { readonly ru: string; readonly dnd5e: string }>> = {
  tiny: { ru: 'Крошечный', dnd5e: 'tiny' },
  small: { ru: 'Маленький', dnd5e: 'sm' },
  medium: { ru: 'Средний', dnd5e: 'med' },
  large: { ru: 'Большой', dnd5e: 'lg' },
  huge: { ru: 'Огромный', dnd5e: 'huge' },
  gargantuan: { ru: 'Громадный', dnd5e: 'grg' },
};

/** «3 (1d4 + 1) дробящего урона»: the damage's words after its number. */
const DAMAGE_RU: Readonly<Record<string, string>> = {
  acid: 'урона кислотой',
  bludgeoning: 'дробящего урона',
  cold: 'урона холодом',
  fire: 'урона огнём',
  force: 'урона силовым полем',
  lightning: 'урона молнией',
  necrotic: 'некротического урона',
  piercing: 'колющего урона',
  poison: 'урона ядом',
  psychic: 'психического урона',
  radiant: 'урона излучением',
  slashing: 'рубящего урона',
  thunder: 'урона звуком',
};

export const CONDITION_RU: Readonly<Record<string, string>> = {
  blinded: 'Ослеплён',
  charmed: 'Очарован',
  deafened: 'Оглох',
  frightened: 'Испуган',
  grappled: 'Схвачен',
  incapacitated: 'Недееспособен',
  invisible: 'Невидим',
  paralyzed: 'Парализован',
  petrified: 'Окаменел',
  poisoned: 'Отравлен',
  prone: 'Сбит с ног',
  restrained: 'Опутан',
  stunned: 'Ошеломлён',
  unconscious: 'Без сознания',
  slowed: 'Замедлен',
};

export const WEAPON_RU: Readonly<Record<string, string>> = {
  longbow: 'Длинный лук',
  shortbow: 'Короткий лук',
  'light-crossbow': 'Лёгкий арбалет',
  dagger: 'Кинжал',
  shortsword: 'Короткий меч',
  longsword: 'Длинный меч',
  rapier: 'Рапира',
  scimitar: 'Скимитар',
  handaxe: 'Ручной топор',
  battleaxe: 'Боевой топор',
  mace: 'Булава',
  warhammer: 'Боевой молот',
  quarterstaff: 'Боевой посох',
  spear: 'Копьё',
  club: 'Дубинка',
  greatclub: 'Палица',
  javelin: 'Метательное копьё',
  'light-hammer': 'Лёгкий молот',
  sickle: 'Серп',
  dart: 'Дротик',
  sling: 'Праща',
  flail: 'Цеп',
  glaive: 'Глефа',
  greataxe: 'Секира',
  greatsword: 'Двуручный меч',
  halberd: 'Алебарда',
  lance: 'Длинное копьё',
  maul: 'Молот',
  morningstar: 'Моргенштерн',
  pike: 'Пика',
  trident: 'Трезубец',
  'war-pick': 'Боевая кирка',
  whip: 'Кнут',
  blowgun: 'Духовая трубка',
  'hand-crossbow': 'Ручной арбалет',
  'heavy-crossbow': 'Тяжёлый арбалет',
  musket: 'Мушкет',
  pistol: 'Пистоль',
};

const SHAPE_RU: Readonly<Record<string, string>> = {
  sphere: 'сфера',
  cube: 'куб',
  cone: 'конус',
  line: 'линия',
  cylinder: 'цилиндр',
  emanation: 'эманация',
};

export const signed = (n: number): string => (n >= 0 ? `+${String(n)}` : `−${String(-n)}`);
export const modifierOf = (score: number): number => Math.floor((score - 10) / 2);

interface Damage {
  readonly count: number;
  readonly sides: number;
  readonly bonus: number;
  readonly type: string;
}
/** «7 (1d8 + 3) рубящего урона»; a flat amount has no dice. */
export function damageRu(damage: Damage): string {
  const words = DAMAGE_RU[damage.type] ?? `урона (${damage.type})`;
  if (damage.count === 0) return `${String(Math.max(0, damage.bonus))} ${words}`;
  const average = Math.max(1, Math.floor((damage.count * (damage.sides + 1)) / 2) + damage.bonus);
  const bonus =
    damage.bonus === 0 ? '' : ` ${damage.bonus > 0 ? '+' : '−'} ${String(Math.abs(damage.bonus))}`;
  return `${String(average)} (${String(damage.count)}d${String(damage.sides)}${bonus}) ${words}`;
}

/** A stat block's actions as the lines of a printed one: «Название. Текст». */
export function actionLinesRu(block: StatBlock): { name: string; text: string }[] {
  const lines: { name: string; text: string }[] = [];
  if (block.attacksPerAction > 1)
    lines.push({
      name: 'Мультиатака',
      text: `Совершает ${String(block.attacksPerAction)} атаки.`,
    });
  for (const attack of block.attacks) {
    const reach =
      attack.kind === 'melee'
        ? `досягаемость ${String(attack.reachFt ?? 5)} фт.`
        : `дистанция ${String(attack.normalRangeFt ?? 0)}/${String(attack.longRangeFt ?? 0)} фт.`;
    const extra = (attack.extraDamage ?? []).map((d) => ` плюс ${damageRu(d)}`).join('');
    lines.push({
      name: attack.name,
      text: `${attack.kind === 'melee' ? 'Рукопашная' : 'Дальнобойная'} атака: ${signed(attack.bonus)} к попаданию, ${reach}, одна цель. Попадание: ${damageRu(attack.damage)}${extra}.`,
    });
  }
  for (const action of block.saveActions ?? []) {
    const area = action.area
      ? ` Область: ${SHAPE_RU[action.area.shape] ?? action.area.shape} ${String(action.area.sizeFt)} фт.`
      : '';
    const damage = action.damage.map((d) => damageRu(d)).join(' и ');
    const success = action.onSuccess === 'half' ? 'вдвое меньше урона' : 'урона нет';
    lines.push({
      name: action.name,
      text: `Спасбросок ${ABILITY_GENITIVE_RU[action.ability] ?? action.ability} Сл ${String(action.dc)}.${area} Провал: ${damage}. Успех: ${success}.`,
    });
  }
  for (const spell of block.spells)
    lines.push({
      name: spell.name,
      text: `Заклинание ${spell.level === 0 ? '(заговор)' : `${String(spell.level)} уровня`}, ${spell.castingTime === 'bonus' ? 'бонусное действие' : 'действие'}, дистанция ${String(spell.rangeFt)} фт.`,
    });
  return lines;
}

const ABILITY_GENITIVE_RU: Readonly<Record<string, string>> = {
  str: 'Силы',
  dex: 'Ловкости',
  con: 'Телосложения',
  int: 'Интеллекта',
  wis: 'Мудрости',
  cha: 'Харизмы',
};

/** A stat block's top lines: AC, hit points, speed, abilities, saves, challenge, conditions. */
export function statLinesRu(block: StatBlock): { name: string; text: string }[] {
  const lines = [
    { name: 'КД', text: String(block.armorClass) },
    { name: 'Хиты', text: String(block.hitPoints.max) },
    { name: 'Скорость', text: `${String(block.speedFt)} фт.` },
    {
      name: 'Характеристики',
      text: ABILITIES.map(
        (a) =>
          `${ABILITY_SHORT_RU[a]} ${String(block.abilities[a])} (${signed(modifierOf(block.abilities[a]))})`,
      ).join(', '),
    },
    {
      name: 'Спасброски',
      text: ABILITIES.map((a) => `${ABILITY_SHORT_RU[a]} ${signed(block.savingThrows[a])}`).join(
        ', ',
      ),
    },
    { name: 'Инициатива', text: signed(block.initiativeBonus) },
  ];
  if (block.size) lines.push({ name: 'Размер', text: SIZE_RU[block.size]?.ru ?? block.size });
  if (block.challenge)
    lines.push({
      name: 'Опасность',
      text: `${block.challenge.rating} (опыт ${String(block.challenge.xp)})`,
    });
  if ((block.conditionImmunities ?? []).length > 0)
    lines.push({
      name: 'Иммунитет к состояниям',
      text: (block.conditionImmunities ?? []).map((c) => CONDITION_RU[c] ?? c).join(', '),
    });
  return lines;
}
