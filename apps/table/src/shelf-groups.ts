import { evenings, type JournalLine } from './dm/journal.ts';
import {
  activeId,
  addGroup,
  bookOf,
  groupName,
  groupOf,
  groupsOf,
  inGroup,
  keysOfGroup,
  MAX_GROUPS,
  NAME_MAX,
  removeGroup,
  renameGroup,
  type Group,
} from './groups.ts';
import { h, icon, store, type Html } from './html.ts';
import { stateCopies, takeCopy } from './packs/state-copies.ts';
import { plural } from './words.ts';

/**
 * The shelf's «Группы игроков» (offline Stage 1600, ADR 0098): the groups one book is led for on
 * this device. A book's tile opens the group the DM's book was last opened for; the window lists
 * them all with when each last played, begins the book for a new group, names a group and takes
 * one off the device (asked twice, and the table as it was stays among the device's copies).
 */
interface Book {
  readonly id: string;
  readonly title: string;
}

/** The tile's button: names the group its buttons open once the book has more than one. */
function buttonWords(book: Book): string {
  const groups = groupsOf(book.id);
  const now = groups.find((g) => inGroup(book.id, g.n) === activeId(book.id));
  return groups.length > 1 && now ? `Группа: ${groupName(now)}` : 'Группы игроков';
}

export const groupsButton = (book: Book): Html =>
  h`<button type="button" class="cast is-quiet groups-open" data-groups="${book.id}">${icon('list')}<span>${buttonWords(book)}</span></button>`;

/** A tile's links and button after its groups changed. */
export function paintTile(tile: HTMLElement, book: Book): void {
  const id = activeId(book.id);
  for (const link of tile.querySelectorAll<HTMLAnchorElement>('a[data-open]'))
    link.href = `#${link.dataset['open'] ?? 'dm'}-${id}`;
  const words = tile.querySelector<HTMLElement>('[data-groups] span');
  if (words) words.textContent = buttonWords(book);
}

const day = (at: number): string =>
  new Date(at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

/** What a group has played, from its journal. */
export function played(lines: readonly JournalLine[]): string {
  const all = evenings(lines);
  const last = all[all.length - 1];
  const at = last?.[last.length - 1]?.at;
  if (!all.length || at === undefined) return 'ещё не играли';
  return `${String(all.length)} ${plural(all.length, 'вечер', 'вечера', 'вечеров')}, последний ${day(at)}`;
}

function row(book: Book, group: Group, count: number, renaming: number | null): Html {
  const id = inGroup(book.id, group.n);
  const active = id === activeId(book.id);
  const name = groupName(group);
  return h`<li data-group="${id}" ${active ? h`class="is-active"` : ''}>
    ${
      renaming === group.n
        ? h`<form class="group-rename" data-group-rename="${id}"><input name="name" maxlength="${NAME_MAX}" value="${group.name}" placeholder="${name}" aria-label="Название группы" autocomplete="off" /><button type="submit" class="cast">Сохранить</button></form>`
        : h`<p class="group-name"><b>${name}</b><small>${active && count > 1 ? 'её открывают кнопки на полке · ' : ''}${played(store.get<JournalLine[]>(`journal:${id}`, []))}</small></p>`
    }
    <div class="group-acts">
      <a class="primary" href="#dm-${id}">${icon('book')}<span>Открыть книгу</span></a>
      <button type="button" class="cast" data-group-name="${id}">Назвать</button>
      ${count > 1 ? h`<button type="button" class="cast" data-group-remove="${id}">Убрать</button>` : ''}
    </div>
  </li>`;
}

function body(book: Book, renaming: number | null, said: string): Html {
  const groups = groupsOf(book.id);
  return h`<div class="groups-head"><h2 id="groups-title">Группы игроков · ${book.title}</h2>
      <button type="button" class="cast is-small" data-groups-close aria-label="Закрыть">${icon('close')}<span></span></button></div>
    <p class="muted">Одну книгу можно вести для нескольких компаний или начать заново. У каждой группы свой стол: открытая страница, журнал вечеров, бои, имена и здоровье героев, уровень и свои коды для телефонов игроков.</p>
    <ul class="groups-list">${groups.map((group) => row(book, group, groups.length, renaming))}</ul>
    ${
      groups.length < MAX_GROUPS
        ? h`<form class="group-new" data-group-new="${book.id}"><label for="group-new-name">Новая группа — книга с первой страницы</label>
        <div class="group-new-row"><input id="group-new-name" name="name" maxlength="${NAME_MAX}" placeholder="Например: Четверг" autocomplete="off" /><button type="submit" class="cast">${icon('plus')}<span>Начать для новой группы</span></button></div></form>`
        : h`<p class="muted">У книги уже ${MAX_GROUPS} групп — уберите ту, что больше не играет.</p>`
    }
    <p class="groups-note" role="status" aria-live="polite">${said}</p>`;
}

export interface ShelfGroups {
  /** A press on a tile's «Группы игроков»; false when the press was not it. */
  press(target: Element): boolean;
  stop(): void;
}

export function mountGroups(
  app: HTMLElement,
  bookBy: (id: string) => Book | undefined,
  changed: (book: Book) => void,
): ShelfGroups {
  const dialog = document.createElement('dialog');
  dialog.className = 'groups-dialog';
  dialog.setAttribute('aria-labelledby', 'groups-title');
  app.append(dialog);
  let book: Book | null = null;
  let renaming: number | null = null;

  const paint = (said = '') => {
    if (!book) return;
    dialog.innerHTML = h`<div class="groups-body">${body(book, renaming, said)}</div>`.text;
    changed(book);
  };

  const onClick = (event: MouseEvent) => {
    const target = event.target as Element;
    if (!book) return;
    // A press on the dimmed page around the window closes it.
    if (target === dialog || target.closest('[data-groups-close]') || target.closest('a.primary')) {
      dialog.close();
      return;
    }
    const naming = target.closest<HTMLElement>('[data-group-name]');
    const remove = target.closest<HTMLElement>('[data-group-remove]');
    if (naming) {
      renaming = groupOf(naming.dataset['groupName'] ?? '');
      paint();
      dialog.querySelector<HTMLInputElement>('.group-rename input')?.focus();
    } else if (remove) {
      const id = remove.dataset['groupRemove'] ?? '';
      if (remove.dataset['armed'] !== '1') {
        remove.dataset['armed'] = '1';
        remove.textContent = 'Нажмите ещё раз — стол этой группы сотрётся';
        return;
      }
      const gone = groupsOf(book.id).find((g) => g.n === groupOf(id));
      const mine = book;
      // The table as it is now stays among the device's copies (offline Stage 1540).
      void takeCopy('group')
        .then(stateCopies)
        .then(([newest]) => {
          const held = keysOfGroup(Object.keys(newest?.state.entries ?? {}), id).length > 0;
          if (removeGroup(id) === null || book !== mine) return;
          renaming = null;
          paint(
            `Группа «${gone ? groupName(gone) : ''}» убрана с этого устройства.${held ? ' Стол, каким он был, остался среди копий на полке.' : ''}`,
          );
        });
    }
  };
  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    if (!book) return;
    const typed = new FormData(form).get('name');
    const name = typeof typed === 'string' ? typed : '';
    if (form.matches('[data-group-rename]')) {
      renameGroup(form.dataset['groupRename'] ?? '', name);
      renaming = null;
      paint();
    } else if (form.matches('[data-group-new]')) {
      const id = addGroup(bookOf(book.id), name);
      const made = id ? groupsOf(book.id).find((g) => g.n === groupOf(id)) : null;
      paint(
        made
          ? `Группа «${groupName(made)}» начата с первой страницы. Кнопки книги на полке теперь открывают её.`
          : '',
      );
    }
  };
  dialog.addEventListener('click', onClick);
  dialog.addEventListener('submit', onSubmit);

  return {
    press(target) {
      const button = target.closest<HTMLElement>('[data-groups]');
      const found = button ? bookBy(button.dataset['groups'] ?? '') : undefined;
      if (!button || !found) return false;
      book = found;
      renaming = null;
      paint();
      dialog.showModal();
      return true;
    },
    stop() {
      dialog.removeEventListener('click', onClick);
      dialog.removeEventListener('submit', onSubmit);
      dialog.remove();
    },
  };
}
