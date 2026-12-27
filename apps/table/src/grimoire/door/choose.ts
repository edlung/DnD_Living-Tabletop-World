import { h, icon, raw, type Html } from '../../html.ts';
import { AGES, familyOf, FAMILIES, suitsAge } from '../../packs/families.ts';
import {
  bestWords,
  capital,
  noteAt,
  tableOf,
  together,
  WANTS,
  type Want,
} from '../../packs/fit.ts';
import type { ShelfBook } from '../../packs/library.ts';
import {
  lengthWords,
  shelfWords,
  suitsTable,
  tableWords,
  toldAt,
} from '../../packs/shelf-words.ts';
import { fold, hasStems } from '../../stem.ts';
import { faceOf } from '../dress.ts';
import { cx } from '../view.ts';

/**
 * To choose a book for the people who will sit down (ADR 0128): «Нас четверо, младшему 12 лет, хотим
 * разгадать тайну». Once anything of it is chosen, every book that suits stands with its own words
 * beside it: whom it is for and how it plays at such a table, the best for it first.
 */
export interface Wish {
  words: string;
  /** The youngest player's age, and how many sit down; 0 for any. */
  age: number;
  size: number;
  /** What the table is in the mood for; '' for anything. */
  want: Want | '';
  /** How far down the shelf it was read. */
  top: number;
}

/** The sentence stays as it was said while its master looks into one book and comes back. */
export const nothing = (): Wish => ({ words: '', age: 0, size: 0, want: '', top: 0 });
export const wish: Wish = nothing();

/** A title is looked for by its words alone; a book is chosen by the rest of the sentence. */
export const choosing = (): boolean => Boolean(wish.age || wish.size || wish.want);

export const fits = (book: ShelfBook): boolean =>
  // For whom a story of one's own is, its master knows.
  (!wish.age || book.source === 'own' || suitsAge(book.audience, wish.age)) &&
  (!wish.size || suitsTable(book.sizes, wish.size) !== null) &&
  (!wish.want || book.fit?.want.includes(wish.want) === true) &&
  (!wish.words || hasStems(fold(shelfWords(book)), fold(wish.words)));

const WE = ['', 'один', 'двое', 'трое', 'четверо', 'пятеро', 'шестеро', 'семеро', 'восьмеро'];

/** A word of the sentence that is chosen from a list. */
const choice = (
  name: 'size' | 'age' | 'want',
  label: string,
  any: string,
  now: number | string,
  all: readonly (readonly [number | string, string])[],
): Html =>
  h`<label class="case-choice"><span>${label}</span><select data-wish="${name}">${[
    [name === 'want' ? '' : 0, any] as const,
    ...all,
  ].map(
    ([value, words]) =>
      h`<option value="${value}" ${value === now ? 'selected' : ''}>${words}</option>`,
  )}</select></label>`;

export function finding(books: readonly ShelfBook[]): Html {
  const ages = AGES.filter(
    (age) =>
      books.some((b) => suitsAge(b.audience, age)) && books.some((b) => !suitsAge(b.audience, age)),
  );
  const sizes = [...new Set(books.flatMap((book) => book.sizes ?? []))].sort((x, y) => x - y);
  const wants = WANTS.filter(([want]) => books.some((book) => book.fit?.want.includes(want)));
  return h`<div class="case-find"><label class="book-find-field">${icon('search')}<span class="sr">Найти книгу</span><input type="search" data-find placeholder="Найти книгу" autocomplete="off" value="${wish.words}" /></label>
    ${
      sizes.length > 1
        ? choice(
            'size',
            'Нас',
            'сколько угодно',
            wish.size,
            sizes.map((n) => [n, WE[n] ?? String(n)] as const),
          )
        : ''
    }
    ${
      ages.length
        ? choice(
            'age',
            'Младшему',
            'сколько угодно',
            wish.age,
            ages.map((n) => [n, `${String(n)} лет`] as const),
          )
        : ''
    }${wants.length > 1 ? choice('want', 'Хотим', 'чего угодно', wish.want, wants) : ''}</div>`;
}

/** Takes in what was chosen or typed; false when the field is not one of the sentence. */
export function said(field: EventTarget | null): boolean {
  if (field instanceof HTMLSelectElement) {
    const name = field.dataset['wish'];
    if (name === 'want') wish.want = WANTS.find(([want]) => want === field.value)?.[0] ?? '';
    else if (name === 'age' || name === 'size') wish[name] = Number(field.value);
    else return false;
  } else if (field instanceof HTMLInputElement && field.matches('[data-find]'))
    wish.words = field.value.trim();
  else return false;
  return true;
}

/** A book with its words beside it; the whole of it opens the book. */
export function told(book: ShelfBook, tome: Html, away: boolean): Html {
  const { fit, sizes = [] } = book;
  // Among those at their best at such a table that alone needs no saying: what changes there does.
  const note =
    fit && (fit.best.includes(wish.size) ? noteAt(fit, wish.size) : toldAt(fit, sizes, wish.size));
  const how = !fit
    ? ''
    : wish.size
      ? note
        ? h`<b>${capital(together(wish.size))}:</b> ${note}.`
        : ''
      : h`<b>Лучше всего</b> ${bestWords(fit)}.`;
  const about = [
    away ? 'нужна сеть' : '',
    book.audience,
    lengthWords(book),
    tableWords(sizes),
  ].filter(Boolean);
  const id = `told-${book.id}`;
  return h`<li data-k="${book.id}"><a href="#start-${book.id}" class="${cx('stand', away && 'is-away')}" aria-labelledby="${id}" aria-describedby="${id}-of">${tome}<span class="told"><strong id="${id}" style="font-family:${raw(faceOf(book))}">${book.title}</strong><span id="${id}-of"><i>${about.map((part, i) => h`${i ? ', ' : ''}<span>${part}</span>`)}</i><span>${fit?.for ?? book.intent}</span>${how ? h`<span>${how}</span>` : ''}${fit?.not ? h`<span class="told-not">Лучше взять другую, если ${fit.not}.</span>` : ''}</span></span></a></li>`;
}

export interface Row {
  readonly k: string;
  readonly name: string;
  readonly note?: string;
  readonly books: readonly ShelfBook[];
}

/** The found books: those at their best at such a table, those that suit too, those for a smaller one. */
export function rows(found: readonly ShelfBook[]): Row[] {
  const byFamily = (books: readonly ShelfBook[]) => [...books].sort((a, b) => place(a) - place(b));
  if (!wish.size) return [{ k: 'told', name: '', books: byFamily(found) }];
  const best = found.filter((book) => book.fit?.best.includes(wish.size));
  const small = found.filter((book) => suitsTable(book.sizes, wish.size) === 'own');
  const other = found.filter((book) => !best.includes(book) && !small.includes(book));
  return [
    { k: 'best', name: `Лучше всего ${together(wish.size)}`, books: byFamily(best) },
    { k: 'other', name: best.length ? 'Тоже подойдут' : '', books: byFamily(other) },
    {
      ...{ k: 'small', name: 'Со своими героями', books: byFamily(small) },
      note: 'Эти книги написаны на меньший стол: кому не хватит героя, тот сядет со своим.',
    },
  ].filter((row) => row.books.length);
}
const place = (book: ShelfBook): number =>
  FAMILIES.findIndex((family) => family.id === familyOf(book.genre ?? ''));

/** The title page's own words of it: whom the book suits, and what to think of beforehand. */
export function suits(book: ShelfBook): Html {
  const { fit, sizes = [] } = book;
  if (!fit) return raw('');
  const now = wish.size && suitsTable(sizes, wish.size) ? wish.size : 0;
  const here = now ? toldAt(fit, sizes, now) : '';
  // What is said of this very table stands above and is not said twice.
  const others = Object.entries(fit.at).filter(([, note]) => !here.includes(note));
  return h`<section class="title-fit" data-k="fit"><h2>Кому подойдёт</h2><p>${fit.for}</p>
    <p>${now ? h`<b>${capital(together(now))}:</b> ${here}. ` : ''}${now && fit.best.includes(now) ? '' : h`<b>Лучше всего</b> ${bestWords(fit)}.`}</p>
    <details class="title-about" data-k="fit-more"><summary>Что учесть, выбирая её</summary><div class="how">
      ${others.map(([key, note]) => h`<p><b>${capital(tableOf(key, sizes))}:</b> ${note}.</p>`)}
      ${fit.master ? h`<p><b>Мастеру:</b> ${fit.master}.</p>` : ''}
      ${fit.not ? h`<p><b>Лучше взять другую,</b> если ${fit.not}.</p>` : ''}
    </div></details></section>`;
}
