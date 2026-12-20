import { h, icon } from './html.ts';
import { AGES, FAMILIES, familyOf, suitsAge } from './packs/families.ts';
import { canKeepBooks, hasPendingBook, isKept, keepBookOffline } from './packs/keep-books.ts';
import type { ShelfBook } from './packs/library.ts';
import { fold, hasStems } from './stem.ts';

/**
 * The library on the shelf (offline Stage 1330): with more than a handful of books, a search by
 * name, the five families of genres, the youngest player's age (offline Stage 1450) and the party
 * sizes narrow the shelf; in a browser each book
 * says whether it is kept for play without a network, and keeps itself with one press.
 */
const MANY = 6;

/** What a tile carries for the filter. */
export function findData(book: ShelfBook): string {
  return h`data-family="${familyOf(book.genre ?? '')}" data-audience="${book.audience ?? ''}" data-sizes="${(book.sizes ?? []).join(' ')}" data-words="${fold(`${book.title} ${book.genre ?? ''}`)}"`
    .text;
}

export function findMarkup(books: readonly ShelfBook[]): string {
  if (books.length <= MANY) return '';
  const sizes = [...new Set(books.flatMap((b) => b.sizes ?? []))].sort((a, b) => a - b);
  const families = FAMILIES.filter((f) => books.some((b) => familyOf(b.genre ?? '') === f.id));
  // Only the ages that narrow something: a shelf of adult books offers none.
  const ages = AGES.filter(
    (age) =>
      books.some((b) => suitsAge(b.audience, age)) && books.some((b) => !suitsAge(b.audience, age)),
  );
  return h`<div class="shelf-find" role="search">
    <label class="find-field">${icon('search')}<span class="sr-only">Найти книгу</span><input type="search" data-find placeholder="Найти книгу" autocomplete="off" /></label>
    <div class="find-chips" role="group" aria-label="Жанр">
      <button type="button" data-family-pick="" aria-pressed="true">Все</button>${families.map(
        (f) =>
          h`<button type="button" data-family-pick="${f.id}" aria-pressed="false">${f.name}</button>`,
      )}
    </div>
    ${
      ages.length
        ? h`<div class="find-chips" role="group" aria-label="Возраст младшего игрока"><span class="find-label">Игрокам от</span>${ages.map(
            (age) =>
              h`<button type="button" data-age-pick="${age}" aria-pressed="false">${age} лет</button>`,
          )}</div>`
        : ''
    }
    ${
      sizes.length > 1
        ? h`<div class="find-chips" role="group" aria-label="Сколько игроков"><span class="find-label">Игроков</span>${sizes.map(
            (n) =>
              h`<button type="button" data-size-pick="${n}" aria-pressed="false">${n}</button>`,
          )}</div>`
        : ''
    }
    <p class="find-count muted" aria-live="polite"></p>
    <p class="find-none" hidden><span>Таких книг на полке нет.</span> <button type="button" class="cast is-small" data-find-reset>${icon('close')}<span>Сбросить</span></button></p>
  </div>`.text;
}

/** Narrows the shelf as the search and the chips say; answers a cleanup. */
export function mountFind(root: HTMLElement): () => void {
  const find = root.querySelector<HTMLElement>('.shelf-find');
  if (!find) return () => undefined;
  let family = '';
  let size = '';
  let age = '';
  const apply = () => {
    // By the word's stem (playtest 2026-12-09, finding 20): «колесо» finds «…в «Сломанном колесе»».
    const words = fold(find.querySelector<HTMLInputElement>('[data-find]')?.value ?? '');
    let shown = 0;
    const tiles = [...root.querySelectorAll<HTMLElement>('.shelf-book')];
    for (const tile of tiles) {
      const fits =
        (!family || tile.dataset['family'] === family) &&
        (!size || (tile.dataset['sizes'] ?? '').split(' ').includes(size)) &&
        (!age || suitsAge(tile.dataset['audience'], Number(age))) &&
        (!words ||
          (tile.dataset['words'] ?? '').includes(words) ||
          hasStems(tile.dataset['words'] ?? '', words));
      tile.hidden = !fits;
      if (fits) shown += 1;
    }
    const count = find.querySelector('.find-count');
    if (count)
      count.textContent =
        shown === tiles.length || shown === 0
          ? ''
          : `Книг: ${String(shown)} из ${String(tiles.length)}`;
    // Nothing fits: said in words, with the way back.
    const none = find.querySelector<HTMLElement>('.find-none');
    if (none) none.hidden = shown > 0;
  };
  const reset = () => {
    family = '';
    size = '';
    age = '';
    const field = find.querySelector<HTMLInputElement>('[data-find]');
    if (field) field.value = '';
    for (const b of find.querySelectorAll<HTMLElement>('[aria-pressed]'))
      b.setAttribute('aria-pressed', String(b.dataset['familyPick'] === ''));
    apply();
    field?.focus();
  };
  const onClick = (event: Event) => {
    if ((event.target as Element).closest('[data-find-reset]')) {
      reset();
      return;
    }
    const chip = (event.target as Element).closest<HTMLElement>(
      '[data-family-pick], [data-size-pick], [data-age-pick]',
    );
    if (!chip || !find.contains(chip)) return;
    if (chip.dataset['familyPick'] !== undefined) {
      family = chip.dataset['familyPick'];
      for (const b of find.querySelectorAll<HTMLElement>('[data-family-pick]'))
        b.setAttribute('aria-pressed', String(b === chip));
    } else if (chip.dataset['agePick'] !== undefined) {
      const picked = chip.dataset['agePick'];
      age = age === picked ? '' : picked;
      for (const b of find.querySelectorAll<HTMLElement>('[data-age-pick]'))
        b.setAttribute('aria-pressed', String(b.dataset['agePick'] === age));
    } else {
      const picked = chip.dataset['sizePick'] ?? '';
      size = size === picked ? '' : picked;
      for (const b of find.querySelectorAll<HTMLElement>('[data-size-pick]'))
        b.setAttribute('aria-pressed', String(b.dataset['sizePick'] === size));
    }
    apply();
  };
  find.addEventListener('click', onClick);
  find.addEventListener('input', apply);
  return () => {
    find.removeEventListener('click', onClick);
    find.removeEventListener('input', apply);
  };
}

const keptLabel = () =>
  h`<span class="is-kept">${icon('lock')}<span>Сохранена для игры без сети</span></span>`.text;

/** In a browser: each shipped book's line on being kept for play without a network. */
export async function paintKeeping(root: HTMLElement, books: readonly ShelfBook[]): Promise<void> {
  if (!canKeepBooks()) return;
  for (const book of books) {
    if (book.source !== 'app') continue;
    const slot = root.querySelector<HTMLElement>(`.shelf-book[data-book="${book.id}"] .book-keep`);
    if (!slot) continue;
    const resume = navigator.onLine && hasPendingBook(book.id);
    const kept = await isKept(book.id, book.version);
    // Without a network a book that was not kept cannot open: said on its tile (offline Stage 1440).
    const away = !kept && !navigator.onLine;
    slot.closest<HTMLElement>('.shelf-book')?.toggleAttribute('data-away', away);
    if (!kept && resume) {
      void keepBookOffline(book.id, book.version)
        .then(() => {
          if (slot.isConnected) slot.innerHTML = keptLabel();
        })
        .catch(() => undefined);
    }
    slot.innerHTML = kept
      ? keptLabel()
      : away
        ? h`<span class="is-away">Без сети не откроется: книга не сохранена на этом устройстве</span>`
            .text
        : h`<button type="button" class="cast is-quiet" data-keep="${book.id}">${icon('flag')}<span>Сохранить для игры без сети</span></button>`
            .text;
  }
}

/** Keeps one book, its button saying how far it got. */
export async function keepFromShelf(button: HTMLElement, book: ShelfBook): Promise<void> {
  const words = button.querySelector('span');
  button.setAttribute('disabled', '');
  try {
    await keepBookOffline(book.id, book.version, (done, total) => {
      if (words) words.textContent = `Сохраняем… ${String(Math.round((done / total) * 100))}%`;
    });
    button.outerHTML = keptLabel();
  } catch {
    button.removeAttribute('disabled');
    if (words) words.textContent = 'Не сохранилась — нужна сеть. Ещё раз';
  }
}
