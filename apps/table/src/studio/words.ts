import { BUILDS, type Build } from '../builds/builds.ts';
import { BUILD_WORDS } from '../builds/names.ts';
import { CLASSES } from '../words.ts';
import type { Job, JobKind, Made } from './link.ts';

/** What the studio's pages say, on the phone and in the master's book (ADR 0126). */

/** The build as the studio is told of it: it knows no classes, only words. */
export const tradeWords = (build: string): string => {
  const found: Build | undefined = BUILDS[build];
  const name = CLASSES[found?.classId ?? ''] ?? '';
  const more = BUILD_WORDS[build];
  return more ? `${name}, ${more}` : name;
};

/** How long a thing usually takes, so that nobody thinks it was lost. */
const WAIT: Readonly<Record<JobKind, string>> = {
  portrait: 'Портрет пишется, это около минуты.',
  story: 'История пишется, это меньше минуты.',
  figure: 'Фигурка раскрашивается, это около минуты.',
  paths: 'Книга перечитывает все вечера и пишет путь героя. Это несколько минут.',
};
const AGAIN: Readonly<Record<JobKind, string>> = {
  portrait: 'Портрет не получился. Попробуйте ещё раз.',
  story: 'История не получилась. Попробуйте ещё раз.',
  figure: 'Фигурка не получилась.',
  paths: 'Путь не получился.',
};
const REFUSED: Readonly<Record<JobKind, string>> = {
  portrait: 'Такое художник рисовать не берётся. Опишите внешность иначе.',
  story: 'О таком книга писать не берётся. Расскажите задумку иначе.',
  figure: 'Такую фигурку художник делать не берётся.',
  paths: 'О таком герое книга путь писать не берётся.',
};
export const LIMIT = 'На этот месяц краски и чернила кончились. Сделанное никуда не денется.';

/** What stands beside a thing while it is made, or when it was not; '' when there is nothing to say. */
export function jobWords(kind: JobKind, job: Job | null | undefined): string {
  switch (job?.state) {
    case 'busy':
      return WAIT[kind];
    case 'failed':
      return AGAIN[kind];
    case 'refused':
      return REFUSED[kind];
    case 'limit':
      return LIMIT;
    case 'code':
      return 'По коду мастера героев больше не осталось. Скажите мастеру: написанное здесь не пропадёт.';
    default:
      return '';
  }
}
export const isBusy = (made: Pick<Made, 'jobs'>): boolean =>
  Object.values(made.jobs).some((job) => job?.state === 'busy');

/** Why the studio did not do it, for whoever pressed. */
export function troubleWords(status: number): string {
  switch (status) {
    case 0:
      return 'Мастерская не отвечает. Проверьте сеть и попробуйте ещё раз.';
    case 401:
      return 'Код мастерской больше не действует. Введите его заново.';
    case 402:
      return 'По этому коду героев больше не осталось.';
    case 404:
      return 'Такого приглашения больше нет.';
    case 409:
      return 'Сейчас этого сделать нельзя: книга уже показывает, как есть.';
    case 422:
      return 'Этой книги мастерская не знает: она пишет героев только для книг библиотеки.';
    case 423:
      return 'Приглашений уже столько, сколько героев осталось по коду. Уберите лишнее, и можно позвать ещё.';
    case 429:
      return 'Слишком часто. Подождите немного.';
    default:
      return 'Не получилось. Попробуйте ещё раз.';
  }
}
