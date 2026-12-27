import { h, type Html } from '../../html.ts';
import { usedIn } from '../../story/edit.ts';
import type { OwnBook } from '../../story/types.ts';
import { evening } from '../../words.ts';
import { face, ink, pageHead, picture, pressing, seal } from '../kit.ts';
import { plate } from '../master/plate.ts';
import { leafAt, type Desk } from '../master/desk.ts';
import type { Spread } from '../master/leaves.ts';
import { cx } from '../view.ts';
import { beside, personPage, placePage, sceneRow } from './beside.ts';
import { leafOf, writing } from './state.ts';

/**
 * «Главы», «Мир» and «Лица» of a story of one's own (ADR 0124). It has no painted map: its places stand by their
 * pictures. Under the pen the same pages add, rename and take out.
 */
const pickOrPage = (desk: Desk, book: OwnBook, page: Html): Html =>
  desk.ui.pen?.pick ? beside(desk, book, redraw) : page;
/** The page that waited for the library is drawn once it is here (`master/notes.ts` hears it). */
const redraw = (): void => {
  document.querySelector('.grimoire')?.dispatchEvent(new Event('ltw-redraw'));
};
const used = (desk: Desk, book: OwnBook, key: string): Html => {
  const scenes = usedIn(book, key);
  return scenes.length
    ? h`<p class="words"><b>В сценах.</b> ${scenes.map((scene) => ink({ act: 'g-go', data: { to: leafOf(desk, book, scene.key) } }, scene.title || 'Без названия', { key: `in-${scene.key}` }))}</p>`
    : h`<p class="soft">Ни в одной сцене его пока нет.</p>`;
};

export function ownWorld(desk: Desk, book: OwnBook): Spread {
  const pen = writing(desk) !== null;
  const open = book.places.find((x) => x.key === desk.ui.place) ?? book.places[0];
  const add = seal(
    { act: 'pen-pick', data: { what: 'place', into: '' } },
    'Добавить место',
    'eye',
    {
      ...{ big: true, key: 'place' },
    },
  );
  return {
    left: h`<div class="card" data-k="own-world">${pageHead('Мир', book.places.length ? 'Места вашей истории. Любое можно показать столу, даже если сцены там нет.' : 'Мест пока нет. Их выбирают из картин всей библиотеки.')}
      ${book.places.length ? h`<ul class="plates own-places">${book.places.map((x) => h`<li data-k="${x.key}"><button type="button" class="${cx(x === open && 'on')}" ${pressing({ act: 'g-place', data: { key: x.key } })} aria-pressed="${String(x === open)}">${picture(x.img?.thumb ?? x.img?.src)}<span>${x.name || 'Без имени'}</span></button></li>`)}</ul>` : picture(desk.look.margin('g-scribe'), 'margin1')}
      <div class="do1">${add}</div></div>`,
    right: pickOrPage(
      desk,
      book,
      !open
        ? h`<div class="card" data-k="own-world-r">${pageHead('Начните с места', 'Одна картина, и история уже где-то происходит.')}</div>`
        : pen
          ? h`${placePage(desk, book, open.key, '')}<div class="how">${used(desk, book, open.key)}</div>`
          : h`<div class="card" data-k="own-place-${open.key}">${pageHead(open.name)}${plate(desk, desk.look.place(open.key), open.name, { kind: 'scene', place: open.key })}<div class="how">${open.description ? h`<p>${open.description}</p>` : ''}${used(desk, book, open.key)}</div></div>`,
    ),
  };
}

export function ownPeople(desk: Desk, book: OwnBook, read: Spread): Spread {
  const pen = writing(desk) !== null;
  const open = book.people.find((x) => x.key === desk.ui.person) ?? book.people[0];
  const add = h`<div class="do1">${seal({ act: 'pen-pick', data: { what: 'person', into: '' } }, 'Добавить лицо', 'letter', { big: true, key: 'person' })}</div>`;
  return {
    left: book.people.length
      ? h`<div class="card" data-k="own-faces">${pageHead('Лица')}<ul class="facesl">${book.people.map(
          (x) =>
            h`<li data-k="${x.key}"><button type="button" data-act="g-person" data-key="${x.key}" class="${x === open ? 'on' : ''}" aria-pressed="${String(x === open)}">${face(desk.look.face(x.key))}<span><b>${x.name || 'Без имени'}</b>${x.look ?? ''}</span></button></li>`,
        )}</ul>${add}</div>`
      : h`<div class="card" data-k="own-faces-none">${pageHead('Лица', 'Здесь будут люди вашей истории. У каждого есть портрет и фигурка для стола.')}${picture(desk.look.margin('g-scribe'), 'margin1')}${add}</div>`,
    right: pickOrPage(
      desk,
      book,
      open && pen
        ? h`${personPage(desk, book, open.key, '')}<div class="how">${used(desk, book, open.key)}</div>`
        : open
          ? read.right
          : h`<div class="card" data-k="own-faces-r">${pageHead('Кого встретят герои', 'Хватит двоих на вечер: кому нужна помощь и кто мешает.')}</div>`,
    ),
  };
}

const WHAT = {
  ...{ line: 'Строка', scene: 'Сцена', night: 'Вечер' },
  ...{ person: 'Лицо', place: 'Место' },
} as const;
/** «Убранное»: nothing written is lost by one press. */
const putAway = ({ gone = [] }: OwnBook): Html =>
  gone.length
    ? h`<details class="wr-gone" data-k="gone"><summary>Убранное: ${gone.length}</summary><ul>${gone.map((one) => h`<li data-k="gone-${one.key}"><span><small>${WHAT[one.what]}</small> ${short(one.name) || 'без названия'}</span>${ink({ act: 'pen-back', data: { key: one.key } }, 'Вернуть', { mark: 'turn', key: `back-${one.key}` })}</li>`)}</ul></details>`
    : h``;
const short = (text: string): string => (text.length > 60 ? `${text.slice(0, 58).trim()}…` : text);

/** The evenings and their scenes, under the pen. */
export function ownContents(desk: Desk, book: OwnBook): Spread {
  const n = desk.ui.evening ?? ('chapter' in leafAt(desk) ? nightNumber(desk) : 1);
  const night = book.nights[n - 1] ?? book.nights[0];
  return {
    left: h`<div class="card" data-k="own-toc">${pageHead(book.title, book.nights.length > 1 ? '' : 'Одного вечера хватит, чтобы сыграть. Следующий напишете потом.')}<ol class="toc">${book.nights.map(
      (one, i) =>
        h`<li data-k="${one.key}" class="${cx(one === night && 'on')}"><button type="button" data-act="g-evening" data-n="${i + 1}" aria-pressed="${String(one === night)}"><b>${i + 1}</b><span>${one.title || evening(i + 1)}</span></button></li>`,
    )}</ol><p class="words">${ink({ act: 'pen-night' }, 'Новый вечер', { mark: 'candle', extra: 'main', key: 'night' })}${ink({ act: 'g-tab', data: { tab: 'about' } }, 'Название, переплёт, файл', { mark: 'quill', key: 'about' })}</p>${putAway(book)}</div>`,
    right: night
      ? h`<div class="card" data-k="own-toc-${night.key}">${pageHead(night.title || evening(n), 'Порядок меняют стрелки. Нажмите сцену, чтобы писать.', night.title ? evening(n) : '')}<ol class="wr-scenes">${night.scenes.map((scene, i) => sceneRow(desk, book, scene, i, night.scenes.length))}</ol>
        <p class="words">${ink({ act: 'pen-scene', data: { night: night.key, after: night.scenes.at(-1)?.key ?? '' } }, 'Добавить сцену', { mark: 'quill', extra: 'main', key: 'scene' })}${ink({ act: 'pen-go', data: { to: leafOf(desk, book, night.key) } }, 'Начало вечера', { mark: 'eye', key: 'opening' })}${book.nights.length > 1 ? ink({ act: 'pen-drop-night', data: { key: night.key } }, 'Убрать вечер') : ''}</p></div>`
      : h``,
  };
}
const nightNumber = (desk: Desk): number => {
  const leaf = leafAt(desk);
  return 'chapter' in leaf ? leaf.chapter : 1;
};
