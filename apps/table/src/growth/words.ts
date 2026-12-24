import type { Campaign } from '../data.ts';
import { figureName } from '../short-names.ts';
import { givenName } from '../hero-names.ts';
import {
  chosenPath,
  heroStage,
  moveOf,
  pactStage,
  type HeroStage,
  type PactStage,
  type Refusal,
  type Writing,
} from './rows.ts';
import { pairOf, type Growth, type GrowthRows, type HeroRow, type PactRow } from './types.ts';

/** The path's words that are the table's own, the same in every book (ADR 0114). */
const HERO_STATE: Readonly<Record<HeroStage, string>> = {
  deed: 'Два пути',
  choose: 'Пора выбрать путь',
  skill: 'Приём доступен',
  gift: 'Приём использован',
  done: 'Опыт передан',
};

const PACT_STATE: Readonly<Record<PactStage, string>> = {
  ask: 'Уговора ещё нет',
  trial: 'Слово дано',
  mend: 'Слово сорвалось',
  move: 'Есть общий ход',
  done: 'Общий ход использован',
};

export const heroState = (row: HeroRow | undefined): string => HERO_STATE[heroStage(row)];
export const pactState = (row: PactRow | undefined): string => PACT_STATE[pactStage(row)];

/** The four steps of a path, in the order they are taken. */
export const STEPS: readonly (readonly [string, (row: HeroRow | undefined) => boolean])[] = [
  ['Поступок', (row) => Boolean(row?.deeds)],
  ['Путь', (row) => Boolean(row?.chosen)],
  ['Приём', (row) => Boolean(row?.used)],
  ['Наследие', (row) => Boolean(row?.gift)],
];

/** The hero's name at this table: the one the players gave, or the book's. */
export const heroName = (campaign: Campaign, key: string): string =>
  givenName(campaign.id, key) ??
  (campaign.roster ?? campaign.heroes).find((hero) => hero.key === key)?.name ??
  key;

/** A first name, as the table calls the hero; the whole name when two begin alike. */
export function shortName(campaign: Campaign, key: string): string {
  const first = (hero: string) => figureName(heroName(campaign, hero));
  const mine = first(key);
  const alike = campaign.heroes.filter((hero) => hero.key !== key && first(hero.key) === mine);
  return alike.length ? heroName(campaign, key) : mine;
}

/** A title in quotation marks: the marks it has of its own become „лапки“ inside them. */
export const quoted = (title: string): string => `«${title.replace(/«/g, '„').replace(/»/g, '“')}»`;

export const pairNames = (campaign: Campaign, pair: string): string =>
  pairOf(pair)
    .map((key) => shortName(campaign, key))
    .join(' и ');

/** What the slip says when something is written down. */
export interface Asking {
  readonly title: string;
  /** The book's words the player answers to. */
  readonly cue: string;
  readonly ask: string;
  readonly save: string;
  /** The technique and the joint move are spent by writing them down. */
  readonly spends: boolean;
}

export function askingFor(
  campaign: Campaign,
  growth: Growth,
  rows: GrowthRows,
  what: Writing,
): Asking | null {
  if ('hero' in what) {
    const path =
      what.kind === 'deed'
        ? growth.heroes[what.hero]?.paths.find((p) => p.key === what.path)
        : chosenPath(growth, what.hero, rows.heroes[what.hero]);
    if (!path) return null;
    if (what.kind === 'deed')
      return {
        title: path.title,
        cue: path.deed,
        ask: 'Какой поступок сыграли?',
        save: 'Открыть путь',
        spends: false,
      };
    return what.kind === 'use'
      ? {
          title: path.skill,
          cue: path.effect,
          ask: 'Что изменилось после приёма?',
          save: 'Приём использован',
          spends: true,
        }
      : {
          title: 'Наследие',
          cue: path.gift,
          ask: 'Кому и что удалось передать?',
          save: 'Опыт передан',
          spends: false,
        };
  }
  const pact = growth.pacts[what.pair];
  if (!pact) return null;
  const row = rows.pacts[what.pair];
  const move = moveOf(pact, row);
  const title = pairNames(campaign, what.pair);
  switch (what.kind) {
    case 'pact':
      return {
        title,
        cue: pact.ask,
        ask: 'Что герои пообещали друг другу?',
        save: 'Оба согласны',
        spends: false,
      };
    case 'strain':
      return {
        title,
        cue: 'Просто не успели — оставьте уговор открытым. Если слово сорвалось, запишите почему: когда герои вместе всё исправят, откроется другой общий ход.',
        ask: 'Что помешало сдержать слово?',
        save: 'Слово сорвалось',
        spends: false,
      };
    case 'keep':
      return {
        title,
        cue: move.trial,
        ask: row?.strain ? 'Как герои вместе всё исправили?' : 'Как герои сдержали слово?',
        save: 'Открыть общий ход',
        spends: false,
      };
    case 'duet':
      return {
        title: move.title,
        cue: move.effect,
        ask: 'Что получилось вместе?',
        save: 'Общий ход использован',
        spends: true,
      };
  }
}

/** What a step back takes off, in the words it was written with; null when nothing is written. */
export function lastWritten(
  campaign: Campaign,
  growth: Growth,
  rows: GrowthRows,
  what: { readonly hero: string } | { readonly pair: string },
): string | null {
  if ('pair' in what) {
    const row = rows.pacts[what.pair];
    return (row?.used ?? row?.kept ?? row?.strain ?? row?.pact)?.text ?? null;
  }
  const row = rows.heroes[what.hero];
  const path = chosenPath(growth, what.hero, row);
  const late = row?.gift ?? row?.used;
  if (late) return late.text;
  if (path) return `${shortName(campaign, what.hero)} выбирает путь ${quoted(path.title)}.`;
  return Object.values(row?.deeds ?? {}).pop()?.text ?? null;
}

export const REFUSED: Readonly<Record<Refusal, string>> = {
  empty: 'Напишите хотя бы одну фразу.',
  same: 'Так уже записано. Опишите другой случай.',
  closed: 'Эту запись уже изменили на другом устройстве. Закройте окно и посмотрите, что записано.',
};

/** What a line of the journal holds (`dm/journal.ts` `write`). */
const LINE = 200;

/** The words that fit after `head`, cut between two words and never without a sign of it. */
function line(head: string, text: string): string {
  const room = LINE - head.length - 1;
  if (text.length <= room) return `${head} ${text}`;
  return `${head} ${text.slice(0, room - 1).replace(/[\s,;:—-]*\S*$/, '')}…`;
}

/** A line for the evening's journal: what was written down, in the table's words. */
export function journalLine(
  campaign: Campaign,
  growth: Growth,
  rows: GrowthRows,
  what: { readonly hero: string } | { readonly pair: string },
): string | null {
  if ('hero' in what) {
    const row = rows.heroes[what.hero];
    const name = shortName(campaign, what.hero);
    const path = chosenPath(growth, what.hero, row);
    if (row?.gift) return line(`${name}: опыт передан.`, row.gift.text);
    if (row?.used && path) return line(`${name}, приём ${quoted(path.skill)}:`, row.used.text);
    if (path) return `${name} выбирает путь ${quoted(path.title)}.`;
    const [key, deed] = Object.entries(row?.deeds ?? {}).pop() ?? [];
    const opened = growth.heroes[what.hero]?.paths.find((p) => p.key === key);
    return deed && opened ? line(`${name}, поступок (${quoted(opened.title)}):`, deed.text) : null;
  }
  const pact = growth.pacts[what.pair];
  const row = rows.pacts[what.pair];
  if (!pact || !row?.pact) return null;
  const names = pairNames(campaign, what.pair);
  if (row.used) return line(`${names}, ${quoted(moveOf(pact, row).title)}:`, row.used.text);
  if (row.kept)
    return line(`${names}: ${row.strain ? 'всё исправили' : 'слово сдержано'}.`, row.kept.text);
  if (row.strain) return line(`${names}: слово сорвалось.`, row.strain.text);
  return line(`${names} договорились.`, row.pact.text);
}
