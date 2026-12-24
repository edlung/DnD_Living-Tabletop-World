import { figureName } from '../../short-names.ts';
import { h, raw, type Html } from '../../html.ts';
import type { ShelfBook } from '../../packs/library.ts';
import { FAMILIES, familyOf } from '../../packs/families.ts';
import { CLASSES, plural } from '../../words.ts';
import { faceOf, tooled } from '../dress.ts';
import { face, picture, pressing } from '../kit.ts';
import { coverOf, paleCover } from '../look.ts';
import { cx } from '../view.ts';

/** The bindings of the library to choose from, and the companies of heroes (ADR 0124). */
/** The closed book: its painted cover with a name tooled into the empty panel. */
export function bound(book: ShelfBook, title: string, extra = ''): Html {
  const cover = coverOf(book.id);
  const long = title.length;
  const size = long > 34 ? 'xs' : long > 24 ? 's' : long > 15 ? 'm' : 'l';
  return h`<span class="${cx('tome', !cover && 'is-plain', paleCover(book.id) && 'is-pale', extra)}" style="--tool:${tooled(book.accent)};--name:${raw(faceOf(book).replaceAll('"', "'"))}">${picture(cover ?? book.cover?.src)}<b class="t-${size}">${title}</b></span>`;
}

/** The books a story can be made of: those this site carries with their pictures. */
export const lenders = (books: readonly ShelfBook[]): readonly ShelfBook[] =>
  books.filter((book) => book.source === 'app' && book.heroes.length > 0);

export function bindings(books: readonly ShelfBook[], chosen: string): Html {
  const all = lenders(books);
  return h`<div class="bindings">${(all.length > 8 ? FAMILIES : [null]).map((family) => {
    const row = all.filter((book) => !family || familyOf(book.genre ?? '') === family.id);
    return row.length
      ? h`<section data-k="b-${family?.id ?? 'all'}">${family ? h`<h4>${family.name}</h4>` : ''}<ul>${row.map(
          (book) =>
            h`<li data-k="${book.id}"><button type="button" class="${cx(book.id === chosen && 'on')}" ${pressing({ act: 'pen-binding', data: { book: book.id } })} aria-pressed="${String(book.id === chosen)}" aria-label="Переплёт книги «${book.title}»" title="Как у книги «${book.title}»">${picture(coverOf(book.id) ?? book.cover?.thumb ?? book.cover?.src)}</button></li>`,
        )}</ul></section>`
      : raw('');
  })}</div>`;
}

/** Who goes: the heroes of one campaign, written whole; whoever is missing comes with their own later. */
export function companies(books: readonly ShelfBook[], chosen: string): Html {
  const all = lenders(books);
  const at = all.find((book) => book.id === chosen) ?? all[0];
  if (!at) return raw('');
  return h`<div class="companies"><label class="case-choice"><span>Герои из книги</span><select data-pen-company>${all.map(
    (book) =>
      h`<option value="${book.id}" ${book.id === at.id ? 'selected' : ''}>${book.title}</option>`,
  )}</select></label>
    <ul class="company-faces">${at.heroes.map(
      (hero) =>
        h`<li data-k="${at.id}-${hero.key}">${face(hero.img?.thumb ?? hero.img?.src ?? null)}<b>${figureName(hero.name)}</b><small>${CLASSES[hero.trade ?? ''] ?? ''}</small></li>`,
    )}</ul>
    <p class="soft">${at.heroes.length} ${plural(at.heroes.length, 'герой', 'героя', 'героев')} на выбор. Кто из них сядет за стол, решите на «Сборе»; там же игрок может прийти со своим героем.</p></div>`;
}
