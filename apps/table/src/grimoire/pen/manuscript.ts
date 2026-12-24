import { h, raw, type Html } from '../../html.ts';
import { figureName } from '../../short-names.ts';
import { trialName } from '../../story/bind.ts';
import type { Line, LineKind, Night, OwnBook, Scene } from '../../story/types.ts';
import { evening } from '../../words.ts';
import { leafAt, type Desk } from '../master/desk.ts';
import { face, ink, picture, pressing, sign } from '../kit.ts';
import { cx } from '../view.ts';
import { area, line as field } from './field.ts';
import { nightAt, sceneAt, WHERE } from './state.ts';

/**
 * The left page under the pen (ADR 0124): the scene as it will be read, each thing that happens a line of its
 * own. What a line is about (a face, a check, a board) lies on the right page while the pen is at it.
 */
export const KINDS: readonly (readonly [LineKind, string, string])[] = [
  ['do', 'Что происходит', 'quill'],
  ['say', 'Кто говорит', 'party'],
  ['roll', 'Проверка', 'die'],
  ['find', 'Находка', 'key'],
  ['letter', 'Письмо', 'letter'],
  ['fight', 'Бой', 'swords'],
];
const MARK = Object.fromEntries(KINDS.map(([kind, , mark]) => [kind, mark]));

/** Where it is: a small picture and the name, pressed to choose another. */
function where(desk: Desk, book: OwnBook, address: string, key: string): Html {
  const place = book.places.find((x) => x.key === key);
  const { pen } = desk.ui;
  const on = pen?.pick?.into === address || (pen?.line === WHERE && !pen.pick);
  // A place that is chosen already opens its own page: its name, its words, another picture.
  const press = place
    ? { act: 'pen-at', data: { key: WHERE } }
    : { act: 'pen-pick', data: { what: 'place', into: address } };
  return h`<button type="button" class="${cx('wr-where', on && 'on', !place && 'is-empty')}" data-k="where-${address}" ${pressing(press)} aria-pressed="${String(on)}">${place?.img ? picture(place.img.thumb ?? place.img.src) : sign('eye')}<span><small>Где это</small><b>${place?.name ?? 'Выбрать место'}</b></span></button>`;
}

/** The hands a line is moved and taken out by: there while the pen is at it. */
const tools = (key: string, i: number, all: number): Html =>
  h`<span class="wr-tools">${tool('pen-move', key, -1, 'Поднять выше', '↑', i === 0)}${tool('pen-move', key, 1, 'Опустить ниже', '↓', i === all - 1)}${tool('pen-drop', key, 0, 'Убрать из сцены', '✕', false)}</span>`;
const tool = (
  act: string,
  key: string,
  by: number,
  words: string,
  mark: string,
  off: boolean,
): Html =>
  h`<button type="button" data-k="${act}-${by}" ${pressing({ act, data: { key, by } })} aria-label="${words}" title="${words}" ${off ? 'disabled' : ''}>${mark}</button>`;

/** What a line says of itself over its words. */
function head(book: OwnBook, one: Line): Html {
  const at = `line:${one.key}`;
  switch (one.kind) {
    case 'say': {
      const person = book.people.find((x) => x.key === one.person);
      return h`<button type="button" class="wr-of" data-k="of" ${pressing({ act: person ? 'pen-at' : 'pen-pick', data: person ? { key: one.key } : { what: 'person', into: `${at}:person` } })}>${person ? h`<b>${person.name || 'Без имени'}</b> <em>говорит</em>` : 'Кто это говорит? Выберите лицо'}</button>`;
    }
    case 'roll':
      return h`<button type="button" class="wr-of" data-k="of" ${pressing({ act: 'pen-at', data: { key: one.key } })}><b>${one.trial ? trialName(one.trial) : 'Проверка'}</b>${one.trial ? h` <em>Сл\u00a0${one.trial.dc}</em>` : ''}</button>`;
    case 'find':
      return field(`${at}:name`, one.name ?? '', {
        ...{ label: 'Как называется находка', empty: 'Что нашли: «Обугленный ключ»' },
        extra: 'wr-named',
      });
    case 'letter':
      return field(`${at}:name`, one.name ?? '', {
        ...{ label: 'Заголовок письма', empty: 'Письмо, записка, объявление: его заголовок' },
        extra: 'wr-named',
      });
    case 'fight': {
      const { war } = one;
      const many = war?.foes.reduce((sum, foe) => sum + foe.count, 0) ?? 0;
      return h`${field(`${at}:name`, one.name ?? '', {
        ...{ label: 'Как называется бой', empty: 'Как назвать бой' },
        extra: 'wr-named',
      })}<button type="button" class="wr-of" data-k="of" ${pressing({ act: 'pen-at', data: { key: one.key } })}>${
        war?.field && many
          ? h`<em>${war.field.name}. ${war.foes.map((foe) => `${foe.name}${foe.count > 1 ? ` ×${String(foe.count)}` : ''}`).join(', ')}</em>`
          : 'Выберите поле и противников'
      }</button>`;
    }
    default:
      return raw('');
  }
}

const EMPTY: Readonly<Record<LineKind, string>> = {
  do: 'Что происходит? Для вас, коротко',
  say: 'Что говорит вслух, его словами',
  roll: 'Что герои пробуют сделать',
  find: 'Как это выглядит: прочтёте вслух',
  letter: 'Текст письма, каким его увидят игроки',
  fight: 'С чего начинается бой',
};
/** What else a line can hold, for the master only. */
function more(one: Line, open: boolean): Html {
  const at = `line:${one.key}`;
  const extra = (name: 'more' | 'other', label: string, empty: string) =>
    open || one[name]
      ? area(`${at}:${name}`, one[name] ?? '', { label, empty, seen: label, extra: 'wr-more' })
      : raw('');
  switch (one.kind) {
    case 'say':
      return extra('more', 'Для вас', 'Что ещё знает, чего хочет, что ответит на вопросы');
    case 'find':
      return extra('more', 'Что это значит', 'Правда о находке, пока столу не видная');
    case 'roll':
      return h`${extra('more', 'Вышло', 'Что получат, если бросок удался')}${extra('other', 'Не вышло', 'Что случится, если нет: история идёт дальше')}`;
    default:
      return raw('');
  }
}

function row(desk: Desk, book: OwnBook, one: Line, i: number, all: number): Html {
  const { pen } = desk.ui;
  const on = pen?.line === one.key;
  const person = one.kind === 'say' ? book.people.find((x) => x.key === one.person) : undefined;
  const aloud = one.kind === 'say' || one.kind === 'find';
  return h`<li class="${cx('wr-line', `k-${one.kind}`, on && 'on')}" data-k="${one.key}" data-line="${one.key}">
    <button type="button" class="wr-mark" ${pressing({ act: 'pen-at', data: { key: one.key } })} aria-pressed="${String(on)}" aria-label="${person ? figureName(person.name) : (KINDS.find(([kind]) => kind === one.kind)?.[1] ?? '')}: строка ${i + 1}">${person ? face(desk.look.face(person.key)) : sign(MARK[one.kind] ?? 'quill')}</button>
    <div>${head(book, one)}${area(`line:${one.key}:text`, one.text, {
      ...{ label: EMPTY[one.kind], empty: EMPTY[one.kind] },
      extra: aloud ? 'wr-aloud' : one.kind === 'letter' ? 'wr-letter' : '',
    })}${more(one, on)}</div>${on ? tools(one.key, i, all) : ''}</li>`;
}

function scene(desk: Desk, book: OwnBook, one: Scene, n: number): Html {
  const at = `scene:${one.key}`;
  return h`<div class="wr" data-k="wr-${one.key}">
    ${field(`${at}:title`, one.title, { label: 'Название сцены', empty: `Сцена ${String(n + 1)}: как её назвать`, extra: 'wr-title' })}
    ${where(desk, book, `${at}:place`, one.place)}
    ${area(`${at}:aloud`, one.aloud, {
      ...{ label: 'Прочитать вслух, когда герои входят', seen: 'Прочитать вслух' },
      ...{ empty: 'Что герои видят, слышат и чувствуют, когда входят. Две или три фразы.' },
      ...{ extra: 'wr-aloud', rows: 2 },
    })}
    ${one.lines.length ? h`<ol class="wr-lines">${one.lines.map((x, i) => row(desk, book, x, i, one.lines.length))}</ol>` : ''}
    <p class="words wr-add" data-k="add"><b>${one.lines.length ? 'Что дальше?' : 'Что здесь случится?'}</b>${KINDS.map(([kind, words, mark]) => ink({ act: 'pen-add', data: { kind } }, words, { mark }))}</p>
    ${area(`${at}:end`, one.end, {
      ...{ label: 'Чем сцена кончается', seen: 'Чем кончается' },
      ...{ empty: 'Когда сцена сыграна и куда она зовёт дальше', extra: 'wr-more' },
    })}
    ${(nightAt(desk, book)?.scenes.length ?? 0) > 1 ? h`<p class="words wr-out" data-k="out">${ink({ act: 'pen-drop-scene', data: { key: one.key } }, 'Убрать эту сцену', { key: 'drop' })}</p>` : ''}</div>`;
}

function opening(desk: Desk, book: OwnBook, one: Night, n: number): Html {
  const at = `night:${one.key}`;
  return h`<div class="wr" data-k="wr-${one.key}"><p class="wr-over">${evening(n)}</p>
    ${field(`${at}:title`, one.title, { label: 'Название вечера', empty: 'Как назвать вечер', extra: 'wr-title' })}
    ${where(desk, book, `${at}:place`, one.place)}
    ${area(`${at}:aloud`, one.aloud, {
      ...{ label: 'Первые слова вечера', seen: 'Прочитать вслух' },
      ...{ empty: 'Первые слова вечера: где герои, какая погода, что их сюда привело.' },
      ...{ extra: 'wr-aloud', rows: 3 },
    })}
    ${area(`${at}:goal`, one.goal, { label: 'Цель вечера', seen: 'Цель вечера', empty: 'Что должно решиться сегодня: «Узнать, кто увёл караван»', extra: 'wr-more' })}
    ${area(`${at}:note`, one.note, { label: 'Для мастера', seen: 'Для вас', empty: 'Что знаете только вы: кто лжёт, что случится само', extra: 'wr-more' })}</div>`;
}

const ending = (one: Night): Html =>
  h`<div class="wr" data-k="wr-${one.key}-end"><p class="wr-over">Конец вечера</p>
    ${area(`night:${one.key}:end`, one.end, {
      ...{ label: 'Последние слова вечера', seen: 'Прочитать вслух' },
      ...{ empty: 'Последние слова вечера: чем он кончился и что ждёт в следующий раз.' },
      ...{ extra: 'wr-aloud', rows: 4 },
    })}</div>`;

export function manuscript(desk: Desk, book: OwnBook): Html {
  const leaf = leafAt(desk);
  const night = nightAt(desk, book);
  const open = sceneAt(desk, book);
  if (leaf.kind === 'scene' && open) return scene(desk, book, open, leaf.page);
  if (!night || !('chapter' in leaf)) return raw('');
  return leaf.kind === 'ending' ? ending(night) : opening(desk, book, night, leaf.chapter);
}
