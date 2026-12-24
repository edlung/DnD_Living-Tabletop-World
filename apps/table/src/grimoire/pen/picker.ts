import type { Picture } from '../../data.ts';
import { h, icon, raw, type Html } from '../../html.ts';
import type { OwnBook } from '../../story/types.ts';
import { ink, pageHead, picture, pressing, word } from '../kit.ts';
import { cx } from '../view.ts';
import { choose, exact, lendingFailed, lent, titleOf, type Lent } from './library.ts';
import type { Pick, Wanted } from './state.ts';

/**
 * The library laid out on the right page (ADR 0124): painted places, faces, creatures and boards of every
 * campaign. A word finds them, a press takes one.
 */
const HEAD: Readonly<Record<Wanted, readonly [string, string]>> = {
  place: ['Выбрать место', 'Картины всей библиотеки. Название перепишете рядом с картиной.'],
  person: ['Выбрать лицо', 'Люди всех кампаний, с фигуркой для стола. Имя дадите своё.'],
  field: ['Выбрать поле боя', 'Карты сверху, с клетками и укрытиями.'],
  foe: ['Кто нападёт', 'Числа книга посчитает под ваших героев сама.'],
};
/** Words to begin with: what stories are most often made of. */
const TRY: Readonly<Record<Wanted, readonly string[]>> = {
  place: ['таверна', 'лес', 'рынок', 'корабль', 'дорога', 'подземелье', 'башня', 'дом'],
  person: ['старик', 'капитан', 'торговец', 'стражник', 'учёный', 'врач', 'ребёнок', 'девушка'],
  field: ['двор', 'лес', 'берег', 'зал', 'улица', 'склад', 'мост', 'корабль'],
  foe: ['разбойник', 'стражник', 'солдат', 'волк', 'растение', 'механизм'],
};
export const PORTION = 24;

const pictureOf = (one: Lent): Picture | null =>
  'map' in one ? one.map : 'img' in one ? one.img : one.token;

/** What this story has already: taken again with one press. */
function mine(own: OwnBook, { what }: Pick): Html {
  const list =
    what === 'place'
      ? own.places.map((x) => ({ key: x.key, name: x.name, img: x.img }))
      : what === 'person'
        ? own.people.map((x) => ({ key: x.key, name: x.name, img: x.img }))
        : [];
  if (!list.length) return raw('');
  return h`<section data-k="mine"><h3>Уже в вашей истории</h3><ul class="${cx('plates', 'lent', what === 'person' && 'are-faces')}">${list.map(
    (x) =>
      h`<li data-k="have-${x.key}"><button type="button" ${pressing({ act: 'pen-have', data: { key: x.key } })}>${picture(x.img?.thumb ?? x.img?.src)}<span>${x.name || 'Без имени'}</span></button></li>`,
  )}</ul></section>`;
}

export function picker(own: OwnBook, pick: Pick): Html {
  const [title, under] = HEAD[pick.what];
  const { words, most, what } = pick;
  const ready = lent() !== null;
  const found = ready ? choose(own, what, words) : [];
  const shown = found.slice(0, most);
  return h`<div class="card wr-pick" data-k="pick-${what}-${pick.into}">${pageHead(title, under)}
    <p class="wr-find"><label class="book-find-field">${icon('search')}<span class="sr">Найти в библиотеке</span><input type="search" data-own data-pen-find data-k="pen-find" autocomplete="off" placeholder="Одним словом: ${TRY[what][0] ?? ''}" value="${words}" /></label>${ink({ act: 'pen-pick-off' }, 'Оставить как было', { key: 'pick-off' })}</p>
    <p class="words wr-try">${TRY[what].map((x) => word({ act: 'pen-try', data: { words: x } }, x, x === words))}</p>
    ${words || pick.into.endsWith(':img') ? '' : mine(own, pick)}
    ${
      !ready
        ? h`<p class="soft" role="status">${lendingFailed() ? h`Библиотека не открылась: нужна сеть. ${ink({ act: 'pen-again' }, 'Попробовать ещё раз')}` : 'Открываю библиотеку…'}</p>`
        : h`<p class="sr" role="status">Нашлось: ${found.length}</p>${words && found.length && !exact(what, words) ? h`<p class="soft">Точно такого в библиотеке нет. Вот что к нему ближе.</p>` : ''}${
            found.length
              ? h`<ul class="${cx('plates', 'lent', what === 'person' && 'are-faces', what === 'foe' && 'are-foes')}">${shown.map(
                  (one) =>
                    h`<li data-k="l-${one.book}-${one.key}"><button type="button" ${pressing({ act: 'pen-take', data: { book: one.book, key: one.key } })} aria-label="${one.name}, из книги «${titleOf(one.book)}»">${picture(pictureOf(one)?.thumb ?? pictureOf(one)?.src)}<span>${one.name}<small>${titleOf(one.book)}</small></span></button></li>`,
                )}</ul>${found.length > shown.length ? h`<p class="words">${ink({ act: 'pen-more' }, `Показать ещё: осталось ${String(found.length - shown.length)}`, { mark: 'eye', key: 'more' })}</p>` : ''}`
              : h`<p class="soft">Такого в библиотеке нет. Попробуйте другое слово или одно из тех, что выше.</p>`
          }`
    }</div>`;
}
