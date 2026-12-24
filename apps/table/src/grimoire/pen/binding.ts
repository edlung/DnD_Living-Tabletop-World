import { eveningOn, evenings, journalOf } from '../../dm/journal.ts';
import { h } from '../../html.ts';
import { openBook } from '../../packs/library.ts';
import { booksHere } from '../../faces.ts';
import { fileName, storyFile } from '../../story/file.ts';
import { bindingOf, companyOf } from '../../story/make.ts';
import type { OwnBook } from '../../story/types.ts';
import { ink, pageHead } from '../kit.ts';
import { openAnew, type Desk } from '../master/desk.ts';
import type { Spread } from '../master/leaves.ts';
import { bindings, companies } from './bindings.ts';
import { area, line as field } from './field.ts';
import { storyOf } from './state.ts';

/** «О книге» of a story of one's own (ADR 0124): its name, what it is about, what it wears, who goes. */
const held = (desk: Desk): boolean =>
  eveningOn(journalOf(desk.campaign)) || evenings(journalOf(desk.campaign)).length > 0;

export function bindingCard(desk: Desk, book: OwnBook): Spread {
  return {
    left: h`<div class="card wr" data-k="about-own">${field('book::title', book.title, { label: 'Название истории', seen: 'Как называется', empty: 'Название истории', extra: 'wr-title' })}
      ${area('book::pitch', book.pitch, { label: 'О чём эта история', seen: 'О чём она', empty: 'Две фразы для полки: что случилось и кто нужен', extra: 'wr-aloud', rows: 3 })}
      <h3>Кто пойдёт</h3>${
        held(desk)
          ? h`<p class="soft">Герои уже в пути, их не меняют посреди дороги. Новый игрок садится со своим героем на «Сборе».</p>`
          : companies(booksHere(), book.company.book)
      }
      <p class="words">${ink({ act: 'pen-file' }, 'Отдать историю другому мастеру', { mark: 'letter' })}${ink({ act: 'g-tab', data: { tab: 'gather' } }, 'К сбору', { mark: 'party' })}</p>
      <p class="soft">В файле только сама история. Что было за вашим столом, останется у вас.</p></div>`,
    right: h`<div class="card" data-k="about-own-r">${pageHead('Переплёт', 'Вместе с ним приходят буквы, печати, кости и стол на телевизоре.')}${bindings(booksHere(), book.binding.book)}</div>`,
  };
}

/** Answers the name of the file. */
export function giveFile(book: OwnBook): string {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([storyFile(book)], { type: 'application/json' }));
  link.download = fileName(book);
  link.click();
  window.setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, 1000);
  return link.download;
}

type Change = (make: (book: OwnBook) => OwnBook) => boolean;
/** The presses of this page; false when the press is not one of them. */
export function pressBinding(desk: Desk, act: string, data: DOMStringMap, change: Change): boolean {
  const book = storyOf(desk);
  if (!book) return false;
  if (act === 'pen-file') {
    giveFile(book);
    return true;
  }
  const from = data['book'];
  if (act !== 'pen-binding' || !from) return false;
  if (from === book.binding.book) return true;
  void openBook(from).then((opened) => {
    const genre = booksHere().find((x) => x.id === from)?.genre ?? '';
    // The whole page changes its clothes: it is opened anew at the same place.
    if (change((x) => ({ ...x, binding: bindingOf(opened, genre) }))) openAnew(null, true);
  });
  return true;
}
export function chooseCompany(desk: Desk, from: string, change: Change): void {
  const book = storyOf(desk);
  if (!book || held(desk) || from === book.company.book) return;
  void openBook(from).then((opened) => {
    if (change((x) => ({ ...x, company: companyOf(opened) }))) openAnew(null, true);
  });
}
