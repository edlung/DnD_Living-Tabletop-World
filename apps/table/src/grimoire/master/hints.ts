import { encounterOf, local } from '../../dm/fight-store.ts';
import { seatOf } from '../../dm/phones.ts';
import { h, raw, store, type Html } from '../../html.ts';
import { ink } from '../kit.ts';
import { leafAt, type Desk } from './desk.ts';

/**
 * Notes in the margin by the master who led this book before: one at a time, where it is needed,
 * and gone once the thing was done or the note was put away. What was learnt is kept on the device
 * for all books; the reminder brings the notes back.
 */
interface Hint {
  readonly id: string;
  readonly text: string | ((desk: Desk) => string);
  readonly when: (desk: Desk) => boolean;
  /** The presses that show the thing is known. */
  readonly acts: readonly string[];
}

const story = ({ ui }: Desk): boolean => ui.tab === 'story' && !ui.fight && !ui.tool && !ui.pen;
const phones = ({ campaign }: Desk): boolean =>
  campaign.heroes.some((hero) => seatOf(campaign.id, hero.key) > 0);
/** A fight on its field, not its summary. */
const goesOn = ({ campaign, ui }: Desk): boolean => {
  const encounter = ui.tab === 'story' && ui.fight ? encounterOf(campaign, ui.fight) : null;
  return encounter !== null && !local(campaign, encounter).ended;
};
const HINTS: readonly Hint[] = [
  {
    id: 'pen',
    text: 'Пишите прямо на странице. Что в рамке, прочтёте столу вслух, остальное видите только вы.',
    when: ({ ui }) => ui.tab === 'story' && ui.pen !== null && !ui.pen.pick && !ui.pen.line,
    acts: ['pen-add', 'pen-down'],
  },
  {
    id: 'read',
    text: 'Строки в рамке читайте столу вслух. Мелкие строки только для вас.',
    when: story,
    acts: ['g-next', 'g-tick'],
  },
  {
    id: 'show',
    text: 'Печать с глазом кладёт картину на стол, и её видят все. Тронете ещё раз, и картина уйдёт.',
    when: story,
    acts: ['cast'],
  },
  {
    id: 'next',
    text: 'Сыграли шаг, жмите «Дальше» внизу. Книга поставит галочку и сама перевернёт страницу.',
    when: story,
    acts: ['g-next'],
  },
  {
    id: 'seals',
    text: 'Стол придумал своё? Печати внизу: позвать на проверку, начать бой, отдохнуть, вручить записку.',
    when: story,
    acts: ['g-tool'],
  },
  {
    id: 'check',
    text: (desk) =>
      `Выберите, кто пробует и что. ${phones(desk) ? 'Кость бросит игрок на телефоне' : 'Игрок бросит настоящий кубик, а вы впишете число'}, сложность знаете только вы.`,
    when: ({ ui }) => ui.tab === 'story' && ui.tool === 'check',
    acts: ['g-ask', 'g-roll-for'],
  },
  {
    id: 'fight',
    text: 'Фигурку ведите пальцем, на столе она пойдёт следом. Герой закончил, жмите «Следующий ход».',
    when: goesOn,
    acts: ['fight-next'],
  },
  {
    id: 'table',
    text: 'Здесь всё, что можно положить на стол сегодня. Для тишины есть «Погасить свечи».',
    when: ({ ui }) => ui.tab === 'table',
    acts: ['cast', 'ambience'],
  },
  {
    id: 'faces',
    text: 'Первыми стоят те, кто придёт сегодня. В тёмной рамке то, чего герои знать не должны.',
    when: ({ campaign, ui }) => ui.tab === 'people' && !campaign.mine,
    acts: ['g-person'],
  },
];

const KEY = 'grimoire:learnt';
const learnt = (): readonly string[] => {
  const kept = store.get<unknown>(KEY, []);
  return Array.isArray(kept) ? kept.filter((x): x is string => typeof x === 'string') : [];
};
export function learn(id: string): void {
  if (!learnt().includes(id)) store.set(KEY, [...learnt(), id]);
}
export const forgetHints = (): void => {
  store.set(KEY, []);
};
export const hintsLeft = (): boolean => HINTS.some((x) => !learnt().includes(x.id));

/** The page a note was put away on: the next one waits for another page, they do not come in a row. */
let quiet = '';
const pageKey = ({ campaign, ui }: Desk): string =>
  [campaign.id, ui.tab, ui.index, ui.sub, ui.fight, ui.tool].join('.');

/** The note for the page that is open: the first one not learnt yet. */
export function hintAt(desk: Desk): string | null {
  if (quiet === pageKey(desk)) return null;
  if (leafAt(desk).kind === 'ending' && story(desk)) return null;
  const known = learnt();
  return HINTS.find((x) => !known.includes(x.id) && x.when(desk))?.id ?? null;
}

/** What was pressed is known from now on; true when a note is gone by it. */
export function learnBy(desk: Desk, act: string): void {
  const at = hintAt(desk);
  for (const hint of HINTS) if (hint.acts.includes(act)) learn(hint.id);
  // A deed goes on from where the first note stood: it was read.
  if (at && act === 'g-next') learn(at);
  if (at && (act === 'g-hint-off' || learnt().includes(at))) quiet = pageKey(desk);
}

/** Looks whether the words of the story leave a note its place; true when it has to go over to the right. */
export function placeHint(desk: Desk, book: HTMLElement): boolean {
  const note = book.querySelector<HTMLElement>('.leaf.l .story > .marg');
  if (!note?.offsetHeight) return false;
  const last = note.previousElementSibling?.getBoundingClientRect().bottom ?? 0;
  if (last + 6 <= note.getBoundingClientRect().top) return false;
  crowded = pageKey(desk);
  return true;
}

/** A page of the story whose words leave a note no room: there it stands on the right. */
let crowded = '';
export function hintLine(desk: Desk, side: 'l' | 'r' = 'l'): Html {
  if ((crowded === pageKey(desk)) !== (side === 'r')) return raw('');
  const id = hintAt(desk);
  const hint = HINTS.find((x) => x.id === id);
  return hint
    ? h`<aside class="marg" data-k="hint-${hint.id}" aria-label="Пометка на полях"><p>${typeof hint.text === 'string' ? hint.text : hint.text(desk)}</p>${ink({ act: 'g-hint-off', data: { hint: hint.id } }, 'Понятно')}</aside>`
    : raw('');
}
