import { editions } from './editions.ts';
import { lengthLine } from './length.ts';
import { dress } from './data.ts';
import { h, icon, must, raw } from './html.ts';
import { ageOf } from './packs/families.ts';
import { PackError } from './packs/format.ts';
import { addBook, listBooks, removeBook, type ShelfBook } from './packs/library.ts';
import { findData, findMarkup, keepFromShelf, mountFind, paintKeeping } from './library-find.ts';
import { KEEPING_WORDS, keeping, unsaved } from './keep.ts';
import { saveStateToFile } from './keep-file.ts';
import { nameGroupHere, forgetHero, myHeroesMarkup } from './my-heroes.ts';
import { canScan, nativeApp, scanHero } from './native.ts';
import { onUpdated, UPDATED_WORDS } from './offline.ts';
import { takeCopy } from './packs/state-copies.ts';
import { loadState, peekState, StateFileError } from './packs/state-file.ts';
import { copiesMarkup, copyPress } from './shelf-copies.ts';
import { activeId } from './groups.ts';
import { groupsButton, mountGroups, paintTile } from './shelf-groups.ts';
import { diaryMarkup, mountDiary } from './diary/shelf-diary.ts';
import { codeMarkup, mountCode } from './remote/shelf-code.ts';

/**
 * The first screen (offline Stage 1210): the shelf of books on this table — the starter book the
 * app ships with and the books added from `.ltwbook` files — each opening as the DM's book, the
 * TV or a player's screen; adding and removing books; saving the table's state to a file and
 * reading it back.
 */
/** LTW Player is a player's app: its shelf opens only players' screens (offline Stage 1280). */
const playerOnly = () => nativeApp() === 'player';

/** A book one player can play says so on its tile (ADR 0115); the others' sizes are in the filter. */
function forWhom(sizes: readonly number[] = []): string {
  if (!sizes.includes(1)) return '';
  return sizes.length === 1 ? ' · для одного игрока' : ' · для одного или трёх игроков';
}

function bookTile(book: ShelfBook): string {
  return h`<article class="shelf-book" data-book="${book.id}" ${raw(findData(book))}>
    <div class="shelf-cover">${book.cover ? h`<img src="${book.cover.thumb ?? book.cover.src}" alt="" />` : ''}${ageOf(book.audience) === null ? '' : h`<span class="shelf-age" aria-label="Возраст ${book.audience ?? ''}">${ageOf(book.audience)}+</span>`}<span class="shelf-title">${book.title}</span></div>
    <div class="shelf-text"><p>${book.intent}</p><p class="muted shelf-length">${lengthLine(book.duration)}${forWhom(book.sizes)}</p></div>
    <div class="shelf-actions">
      ${
        playerOnly()
          ? h`<a class="primary" href="#player-${book.id}">${icon('people')}<span>Экран игрока</span></a>`
          : // The group of players the DM's book was last opened for (offline Stage 1600).
            h`<a class="primary" data-open="dm" href="#dm-${activeId(book.id)}">${icon('book')}<span>Книга мастера</span></a>
      <a class="cast is-wide" data-open="tv" href="#tv-${activeId(book.id)}">${icon('tv')}<span>Телевизор</span></a>
      <a class="cast is-wide" data-open="player" href="#player-${activeId(book.id)}">${icon('people')}<span>Экран игрока</span></a>
      ${groupsButton(book)}`
      }
      ${book.source === 'device' ? h`<button type="button" class="cast is-quiet" data-remove="${book.id}">${icon('close')}<span>Убрать с устройства</span></button>` : ''}
    </div>
    <div class="book-keep"></div>
  </article>`.text;
}

/** The reminder to save, shown while the table changed since its last save (offline Stage 1320). */
function paintKeepIn(app: HTMLElement): void {
  const box = app.querySelector<HTMLElement>('.keep-unsaved');
  if (box) box.hidden = !unsaved();
  // …and the copies the device took by itself (offline Stage 1540).
  const copies = app.querySelector<HTMLElement>('.shelf-copies-host');
  if (copies)
    void copiesMarkup().then((markup) => {
      copies.innerHTML = markup;
    });
}

export async function mountShelf(app: HTMLElement): Promise<() => void> {
  const paintKeep = () => {
    paintKeepIn(app);
  };
  // Who holds what is said before the books (playtest 2026-12-09, finding 20: it lay under 54 of
  // them).
  document.title = 'Стол без сети';
  app.innerHTML = h`<div class="start">
    <header class="start-head">
      <span class="eyebrow">Living Tabletop World</span>
      <h1>Стол без сети</h1>
      <p class="lede">Игра за одним столом, без интернета и без сервера. Мастер ведёт игру по книге, телевизор показывает столу картинки, карту, бой и кубики, у игроков на телефонах — карточки героев.</p>
    </header>
    ${
      canScan()
        ? h`<section class="shelf-scan" aria-label="Код героя"><button type="button" class="primary" data-scan>${icon('people')}<span>Сканировать код героя</span></button><p class="muted">Мастер показывает QR-код героя в своей книге — наведите камеру, и откроется карточка с кубиками.</p></section>`
        : ''
    }
    ${myHeroesMarkup()}
    <section class="shelf-keep" aria-label="Сохранность стола">
      <div class="keep-unsaved" hidden><p><b>Стол изменился с последнего сохранения.</b> Сохраните состояние в файл: если браузер или устройство сотрёт данные, из файла всё вернётся.</p><button type="button" class="primary" data-save>${icon('flag')}<span>Сохранить сейчас</span></button></div>
      <div class="keep-updated" hidden><p>${UPDATED_WORDS}</p><button type="button" class="primary" data-reopen>${icon('book')}<span>Открыть заново</span></button></div>
      <p class="keep-line muted"></p>
    </section>
    <ol class="devices" aria-label="Кому какой экран">
      <li><span class="device-icon">${icon('book')}</span><b>Книга мастера</b><span>Планшет или ноутбук: вся кампания — сценарий, описания, реплики, подсказки.</span></li>
      <li><span class="device-icon">${icon('tv')}</span><b>Телевизор</b><span>Второй экран того же устройства: кабель, AirPlay или трансляция. Показывает только то, что выводит мастер.</span></li>
      <li><span class="device-icon">${icon('dice')}</span><b>Кубики</b><span>Мастер бросает себе или на стол: 3D-кубики катятся по приглушённой картинке телевизора.</span></li>
      <li><span class="device-icon">${icon('people')}</span><b>Экран игрока</b><span>Карточка героя в стиле кампании и свои 3D-кубики.</span></li>
    </ol>
    ${typeof __LTW_SITE__ !== 'undefined' && __LTW_SITE__ && !nativeApp() ? editions() : ''}
    <section class="shelf" aria-label="Книги"><p class="muted">Загружаем книги…</p></section>
    <section class="shelf-tools" aria-label="Книги и состояние на этом устройстве">
      <label class="cast is-wide file-button">${icon('book')}<span>Добавить книгу из файла</span><input type="file" accept=".ltwbook" data-add hidden /></label>
      <button type="button" class="cast is-wide" data-save>${icon('flag')}<span>Сохранить состояние в файл</span></button>
      <label class="cast is-wide file-button">${icon('flag')}<span>Загрузить состояние из файла</span><input type="file" accept=".json,application/json" data-load hidden /></label>
      <a class="cast is-wide" href="#check">${icon('check')}<span>Проверить это устройство</span></a>
      <p class="shelf-note muted" role="status" aria-live="polite"></p>
      <div class="shelf-copies-host"></div>
      <div class="shelf-code-host">${raw(codeMarkup())}</div>
      <div class="shelf-diary-host">${raw(diaryMarkup())}</div>
    </section>
  </div>`.text;
  const shelf = must<HTMLElement>(app, '.shelf');
  const note = must<HTMLElement>(app, '.shelf-note');
  const tell = (text: string) => {
    note.textContent = text;
  };

  let books: ShelfBook[] = [];
  /** A state file chosen and read, waiting for the DM's «Загрузить». */
  let waiting: string | null = null;
  let unfind: () => void = () => undefined;
  const paint = async () => {
    books = await listBooks();
    unfind();
    shelf.innerHTML = books.length
      ? findMarkup(books) +
        h`<div class="shelf-grid">${raw(books.map(bookTile).join(''))}</div>`.text
      : '<p class="muted">На этом устройстве пока нет книг. Добавьте книгу из файла.</p>';
    for (const tile of shelf.querySelectorAll<HTMLElement>('.shelf-book')) {
      const book = books.find((b) => b.id === tile.dataset['book']);
      if (book) dress(tile, book);
    }
    unfind = mountFind(shelf);
    void paintKeeping(shelf, books);
  };

  const groups = mountGroups(
    app,
    (id) => books.find((b) => b.id === id),
    (book) => {
      const tile = shelf.querySelector<HTMLElement>(`.shelf-book[data-book="${book.id}"]`);
      if (tile) paintTile(tile, book);
      paintKeep();
    },
  );

  const onClick = (event: MouseEvent) => {
    const target = event.target as Element;
    if (groups.press(target)) return;
    const alias = target.closest<HTMLElement>('[data-alias]')?.dataset['alias'];
    if (alias) {
      const name = nameGroupHere(alias);
      for (const item of app.querySelectorAll<HTMLElement>('[data-group-label]'))
        if (item.dataset['groupLabel'] === alias) item.textContent = name;
      return;
    }
    const remove = target.closest<HTMLElement>('[data-remove]');
    const keep = target.closest<HTMLElement>('[data-keep]');
    const forget = target.closest<HTMLElement>('[data-forget]');
    if (forget) {
      const [book = '', hero = ''] = (forget.dataset['forget'] ?? '').split(':');
      forgetHero(book, hero);
      forget.closest('li')?.remove();
    } else if (target.closest('[data-reopen]')) {
      location.reload();
    } else if (target.closest('[data-copy]')) {
      void copyPress(target).then((said) => {
        if (!said) return;
        tell(said);
        paintKeep();
      });
    } else if (keep) {
      const book = books.find((b) => b.id === keep.dataset['keep']);
      if (book) void keepFromShelf(keep, book);
    } else if (target.closest('[data-scan]')) {
      scanHero();
    } else if (remove) {
      // Asked first (offline Stage 1460): the second press within a few seconds takes the book off.
      if (remove.dataset['armed'] !== '1') {
        remove.dataset['armed'] = '1';
        const words = remove.querySelector('span');
        const was = words?.textContent ?? '';
        if (words) words.textContent = 'Нажмите ещё раз — книга сотрётся с устройства';
        window.setTimeout(() => {
          if (!remove.isConnected) return;
          delete remove.dataset['armed'];
          if (words) words.textContent = was;
        }, 5000);
        return;
      }
      const id = remove.dataset['remove'] ?? '';
      void removeBook(id).then(async () => {
        tell('Книга убрана с этого устройства.');
        await paint();
      });
    } else if (target.closest('[data-load-yes]') && waiting) {
      const text = waiting;
      waiting = null;
      // The table as it is now stays among the device's copies (offline Stage 1540).
      void takeCopy('load').then((copied) => {
        try {
          const count = loadState(localStorage, text);
          tell(
            `Состояние загружено: ${String(count)} записей.${copied ? ' Прежнее осталось среди копий стола.' : ''}`,
          );
        } catch (error) {
          tell(error instanceof StateFileError ? error.message : 'Файл не прочитался.');
        }
        paintKeep();
      });
    } else if (target.closest('[data-load-no]')) {
      waiting = null;
      tell('Состояние стола осталось как было.');
    } else if (target.closest('[data-save]')) {
      saveStateToFile();
      tell('Состояние стола сохранено в файл.');
      paintKeep();
    }
  };
  const onChange = (event: Event) => {
    const input = event.target as HTMLInputElement;
    // Only the two file pickers: a group's name typed in its window is not theirs.
    if (input.type !== 'file') return;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (input.matches('[data-add]')) {
      tell('Добавляем книгу…');
      void addBook(file)
        .then(async (book) => {
          tell(`Книга «${book.title}» добавлена на это устройство.`);
          await paint();
        })
        .catch((error: unknown) => {
          tell(error instanceof PackError ? error.message : 'Книга не добавилась.');
        });
    } else if (input.matches('[data-load]')) {
      // Asked first (offline Stage 1460): a file's state takes the place of what the table has now.
      void file.text().then((text) => {
        try {
          const { count, saved } = peekState(text);
          waiting = text;
          const day = saved ? ` от ${new Date(saved).toLocaleDateString('ru')}` : '';
          note.innerHTML =
            h`<span>В файле ${count} записей${day}. Они заменят состояние стола на этом устройстве: открытые страницы, бои, заметки.</span> <button type="button" class="cast is-quiet" data-load-yes>Загрузить</button> <button type="button" class="cast is-quiet" data-load-no>Оставить как есть</button>`.text;
        } catch (error) {
          tell(error instanceof StateFileError ? error.message : 'Файл не прочитался.');
        }
      });
    }
  };
  // The network came or went: each book says again whether it opens without one.
  const onNetwork = () => {
    void paintKeeping(shelf, books);
  };
  window.addEventListener('online', onNetwork);
  window.addEventListener('offline', onNetwork);
  app.addEventListener('click', onClick);
  app.addEventListener('change', onChange);
  // The evening's diary for a look afterwards (offline Stage 1660).
  const offDiary = mountDiary(must<HTMLElement>(app, '.shelf-diary-host'));
  // The table kept by a code on the site's server (offline Stage 1710).
  const offCode = mountCode(must<HTMLElement>(app, '.shelf-code-host'), paintKeep);
  paintKeep();
  // A newer version of the table took this page's place (offline Stage 1540).
  const offUpdated = onUpdated(() => {
    must<HTMLElement>(app, '.keep-updated').hidden = false;
  });
  void keeping().then((state) => {
    must<HTMLElement>(app, '.keep-line').textContent = KEEPING_WORDS[state];
    app.querySelector<HTMLElement>('.shelf-keep')?.setAttribute('data-keeping', state);
  });
  try {
    await paint();
  } catch {
    shelf.innerHTML = '<p class="muted">Книги не загрузились. Обновите страницу.</p>';
  }
  return () => {
    unfind();
    groups.stop();
    offUpdated();
    offDiary();
    offCode();
    window.removeEventListener('online', onNetwork);
    window.removeEventListener('offline', onNetwork);
    app.removeEventListener('click', onClick);
    app.removeEventListener('change', onChange);
  };
}
