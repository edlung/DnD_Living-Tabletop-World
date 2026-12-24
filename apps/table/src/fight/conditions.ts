/**
 * The fifteen conditions of the SRD 5.2.1 (ADR 0078 §3) as the table names them, with the line the
 * DM's slip shows and what each does to attacks, saving throws and speed. Words are the rules', not
 * a book's; the effects are what `rules.ts` reads.
 */
export type ConditionId =
  | 'blinded'
  | 'charmed'
  | 'deafened'
  | 'exhaustion'
  | 'frightened'
  | 'grappled'
  | 'incapacitated'
  | 'invisible'
  | 'paralyzed'
  | 'petrified'
  | 'poisoned'
  | 'prone'
  | 'restrained'
  | 'stunned'
  | 'unconscious';

export interface ConditionRule {
  readonly name: string;
  readonly line: string;
  /** Its own attack rolls. */
  readonly attacks?: 'advantage' | 'disadvantage';
  /** Attack rolls against it (prone: only from within 5 feet; from further, disadvantage). */
  readonly against?: 'advantage' | 'disadvantage' | 'prone';
  /** A hit from within 5 feet is a critical hit. */
  readonly closeCrit?: boolean;
  /** Fails Strength and Dexterity saving throws. */
  readonly failsStrDex?: boolean;
  readonly speedZero?: boolean;
  /** Cannot act: concentration ends. */
  readonly incapacitated?: boolean;
}

export const CONDITIONS: Readonly<Record<ConditionId, ConditionRule>> = {
  blinded: {
    name: 'Ослеплён',
    line: 'Не видит; его атаки с помехой, атаки по нему с преимуществом.',
    attacks: 'disadvantage',
    against: 'advantage',
  },
  charmed: {
    name: 'Очарован',
    line: 'Не атакует того, кто очаровал; тот получает преимущество в общении с ним.',
  },
  deafened: { name: 'Оглох', line: 'Не слышит; проваливает проверки, где нужен слух.' },
  exhaustion: {
    name: 'Истощение',
    line: 'Каждая степень: −2 к броскам к20 и −5 футов скорости; шесть степеней — смерть.',
  },
  frightened: {
    name: 'Испуган',
    line: 'Помеха на атаки и проверки, пока видит источник страха; не подходит к нему.',
    attacks: 'disadvantage',
  },
  grappled: {
    name: 'Схвачен',
    line: 'Скорость 0; помеха на атаки по всем, кроме схватившего.',
    speedZero: true,
  },
  incapacitated: {
    name: 'Недееспособен',
    line: 'Ни действий, ни бонусных действий, ни реакций; концентрация прерывается.',
    incapacitated: true,
  },
  invisible: {
    name: 'Невидим',
    line: 'Его атаки с преимуществом, атаки по нему с помехой.',
    attacks: 'advantage',
    against: 'disadvantage',
  },
  paralyzed: {
    name: 'Парализован',
    line: 'Недееспособен, скорость 0, проваливает спасброски Силы и Ловкости; атаки по нему с преимуществом, попадание вблизи — критическое.',
    against: 'advantage',
    closeCrit: true,
    failsStrDex: true,
    speedZero: true,
    incapacitated: true,
  },
  petrified: {
    name: 'Окаменел',
    line: 'Недееспособен, скорость 0, проваливает спасброски Силы и Ловкости; атаки по нему с преимуществом; сопротивление всему урону.',
    against: 'advantage',
    failsStrDex: true,
    speedZero: true,
    incapacitated: true,
  },
  poisoned: {
    name: 'Отравлен',
    line: 'Помеха на атаки и проверки характеристик.',
    attacks: 'disadvantage',
  },
  prone: {
    name: 'Сбит с ног',
    line: 'Его атаки с помехой; по нему вблизи — с преимуществом, издали — с помехой. Встать — половина скорости.',
    attacks: 'disadvantage',
    against: 'prone',
  },
  restrained: {
    name: 'Опутан',
    line: 'Скорость 0; его атаки с помехой, по нему с преимуществом; помеха на спасброски Ловкости.',
    attacks: 'disadvantage',
    against: 'advantage',
    speedZero: true,
  },
  stunned: {
    name: 'Ошеломлён',
    line: 'Недееспособен, проваливает спасброски Силы и Ловкости; атаки по нему с преимуществом.',
    against: 'advantage',
    failsStrDex: true,
    incapacitated: true,
  },
  unconscious: {
    name: 'Без сознания',
    line: 'Недееспособен, лежит, скорость 0; атаки по нему с преимуществом, попадание вблизи — критическое.',
    against: 'advantage',
    closeCrit: true,
    failsStrDex: true,
    speedZero: true,
    incapacitated: true,
  },
};

export const CONDITION_IDS = Object.keys(CONDITIONS) as ConditionId[];

export const isCondition = (id: string): id is ConditionId => id in CONDITIONS;

/** A condition on a figure: for so many of its turns, or until the DM removes it (`null`). */
export interface Condition {
  readonly id: ConditionId;
  readonly rounds: number | null;
}
