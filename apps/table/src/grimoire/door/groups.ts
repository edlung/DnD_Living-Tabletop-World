import { evenings, journalOf } from '../../dm/journal.ts';
import {
  activeId,
  addGroup,
  enterGroup,
  groupName,
  groupOf,
  groupsOf,
  inGroup,
  MAX_GROUPS,
  NAME_MAX,
  removeGroup,
  renameGroup,
  type Group,
} from '../../groups.ts';
import { h, type Html } from '../../html.ts';
import type { ShelfBook } from '../../packs/library.ts';
import { saveStateToFile } from '../../keep-file.ts';
import { takeCopy } from '../../packs/state-copies.ts';
import { played } from '../../shelf-groups.ts';
import { ink } from '../kit.ts';
import { cx } from '../view.ts';

/**
 * «Группы игроков» on a book's title page (ADR 0098): one book led for several companies, or begun
 * again. Each has its own table; the page opens the one that is chosen. A group taken off is asked
 * about twice, and the table as it was stays among the device's copies.
 */
interface Asked {
  naming: number | null;
  removing: number | null;
  /** What became of the group taken off. */
  said: string;
}
const asked: Asked = { naming: null, removing: null, said: '' };

const field = (
  id: string,
  label: string,
  value: string,
  act: string,
  yes: string,
  hint: string,
): Html =>
  h`<form class="pen" data-send="${act}" data-k="f-${act}"><label for="${id}">${label}</label><input id="${id}" name="name" maxlength="${NAME_MAX}" value="${value}" placeholder="${hint}" autocomplete="off" />${ink({ act }, yes, { mark: 'quill' })}</form>`;

function row(book: ShelfBook, group: Group, active: boolean): Html {
  const id = inGroup(book.id, group.n);
  const name = groupName(group);
  return h`<li data-k="g-${group.n}" class="${cx(active && 'on')}">
    <button type="button" class="word ${active ? 'on' : ''}" data-act="group" data-n="${group.n}" aria-pressed="${String(active)}">${name}</button><small>${played(journalOf({ id }))}</small>
    ${
      active
        ? h`<p class="words">${ink({ act: 'group-name' }, 'Назвать')}${ink({ act: 'group-off' }, asked.removing === group.n ? 'Точно убрать её стол?' : 'Убрать')}</p>${asked.removing === group.n ? h`<p class="soft">Перед этим книга сделает копию: вернуть стол можно в ящике на полке.</p>` : ''}`
        : ''
    }
    ${asked.naming === group.n ? field('group-name', 'Как зовут эту группу', group.name, 'group-named', 'Записать', name) : ''}</li>`;
}

export function groupsPart(book: ShelfBook): Html {
  const groups = groupsOf(book.id);
  const now = groupOf(activeId(book.id));
  const more =
    groups.length < MAX_GROUPS
      ? h`<details data-k="group-new"><summary>Начать для другой группы</summary><p class="soft">Книга откроется с первой страницы, а стол нынешней группы останется как есть: у каждой свои герои, летопись и закладка.</p>${field('group-new', 'Как зовут новую группу', '', 'group-add', 'Начать', 'Например, Четверг')}</details>`
      : h`<p class="soft">У книги уже ${MAX_GROUPS} групп. Уберите ту, что больше не играет.</p>`;
  return h`<section class="title-groups" data-k="groups">${
    groups.length > 1
      ? h`<h2>Чей это стол</h2><ul>${groups.map((group) => row(book, group, group.n === now))}</ul>`
      : ''
  }${
    evenings(journalOf({ id: inGroup(book.id, now) })).length
      ? book.source === 'own'
        ? h`<p class="words">${ink({ act: 'group-file' }, 'Сохранить игру этого стола', { mark: 'candle' })}<small>Вместе с тем, что уже сыграно: для вас или того, кто поведёт этот стол дальше.</small></p>`
        : h`<p class="words">${ink({ act: 'group-file' }, 'Стол этой книги в файл', { mark: 'letter' })}<small>Без кодов подключения и без других столов: такой файл можно передать.</small></p>`
      : ''
  }${asked.said ? h`<p class="soft" role="status">${asked.said}</p>` : ''}${more}</section>`;
}

/** Wires the part; `draw` puts the page anew. */
export function bindGroups(host: HTMLElement, book: ShelfBook, draw: () => void): () => void {
  Object.assign(asked, { naming: null, removing: null, said: '' } satisfies Asked);
  const now = () => groupOf(activeId(book.id));
  const send = (act: string, form: HTMLFormElement) => {
    const input = form.querySelector('input');
    const name = input?.value ?? '';
    if (act === 'group-named') renameGroup(activeId(book.id), name);
    else if (addGroup(book.id, name)) {
      if (input) input.value = '';
      form.closest('details')?.removeAttribute('open');
      form.closest('details')?.removeAttribute('data-live-open');
    }
    asked.naming = null;
    draw();
  };
  const onClick = (event: MouseEvent) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-act^="group"]');
    if (!target) return;
    const act = target.dataset['act'];
    const form = target.closest('form');
    if (form) {
      event.preventDefault();
      send(form.dataset['send'] ?? '', form);
      return;
    }
    asked.said = '';
    if (act !== 'group-off') asked.removing = null;
    if (act === 'group-file')
      saveStateToFile(
        ...([new Date(), inGroup(book.id, now())] as const),
        // A master's own story has no name of its own in the address: the file is called by its title.
        book.source === 'own' ? `игра ${book.title}` : undefined,
      );
    if (act === 'group') enter(Number(target.dataset['n'] ?? 0));
    if (act === 'group-name') asked.naming = asked.naming === null ? now() : null;
    if (act === 'group-off') {
      const n = now();
      if (asked.removing !== n) asked.removing = n;
      else {
        asked.removing = null;
        void takeCopy('group').then(() => {
          const gone = groupsOf(book.id).find((x) => x.n === n);
          removeGroup(inGroup(book.id, n));
          asked.said = `${gone ? `«${groupName(gone)}» больше не за этой книгой. ` : ''}Стол, каким он был, лежит среди копий в ящике: оттуда его можно вернуть.`;
          draw();
        });
      }
    }
    draw();
    if (act === 'group-name') host.querySelector<HTMLInputElement>('#group-name')?.focus();
  };
  const enter = (n: number) => {
    asked.naming = null;
    enterGroup(inGroup(book.id, n));
  };
  const onSubmit = (event: SubmitEvent) => {
    const form = event.target as HTMLFormElement;
    if (!form.dataset['send']?.startsWith('group')) return;
    event.preventDefault();
    send(form.dataset['send'], form);
  };
  host.addEventListener('click', onClick);
  host.addEventListener('submit', onSubmit);
  return () => {
    host.removeEventListener('click', onClick);
    host.removeEventListener('submit', onSubmit);
  };
}
