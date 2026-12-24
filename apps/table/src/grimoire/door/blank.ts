import { bookOf } from '../../groups.ts';
import { h, must, type Html } from '../../html.ts';
import { openBook, type ShelfBook } from '../../packs/library.ts';
import { PackError } from '../../packs/format.ts';
import { addStoryFile } from '../../story/file.ts';
import { keepOwnBook } from '../../story/keep.ts';
import { bindingOf, companyOf, newStory } from '../../story/make.ts';
import { SHORT } from '../../story/types.ts';
import { wear } from '../dress.ts';
import { ornament, seal, sign } from '../kit.ts';
import { keepTab } from '../master/desk.ts';
import { bindings, bound, companies, lenders } from '../pen/bindings.ts';
import { keepPen } from '../pen/state.ts';
import { pageSound } from '../sounds.ts';
import { keepOpen, markMore, patch, watchScroll } from '../view.ts';
import { fit } from './shelf.ts';

/**
 * «Чистая книга» (ADR 0124, `#start-new`): a name, a binding, the heroes who go. One press, and the book
 * lies open at its first page with the pen ready.
 */
const FIRST = 'thorn-abbey';

export function blankPage(host: HTMLElement, books: readonly ShelfBook[]): () => void {
  const all = lenders(books);
  const begin = all.find((book) => book.id === FIRST) ?? all[0];
  const o = {
    title: '',
    binding: begin?.id ?? '',
    /** The heroes follow the binding until they are chosen by themselves. */
    company: null as string | null,
    said: '',
    busy: false,
  };
  let off = begin ? wear(begin) : () => undefined;
  let alive = true;
  document.title = 'Своя история';
  host.innerHTML =
    h`<div class="door is-open is-blank"><a class="back ink" href="#start">${sign('turn')}<span>К полке</span></a>
    <article class="title-spread"><div class="end-paper"><div class="blank-cover"></div></div>
      <div class="title-leaf scroll" tabindex="0" aria-label="Чистая книга"></div></article></div>`.text;
  const cover = must<HTMLElement>(host, '.blank-cover');
  const leaf = must<HTMLElement>(host, '.title-leaf');

  const page = (): Html =>
    h`<header><p class="light">Чистая книга</p><h1>Своя история</h1></header>${ornament('line')}
      <p>Вечера, сцены и слова вслух напишете вы. Места, людей и врагов возьмёте из библиотеки, они уже нарисованы. Телевизор, телефоны и бои работают как в любой книге.</p>
      <label class="blank-name"><span>Как она называется</span><input data-own data-k="name" data-blank="title" maxlength="${SHORT}" autocomplete="off" placeholder="Мост через Полночь" value="" /></label>
      ${o.said ? h`<p class="case-said" role="alert">${o.said}</p>` : ''}
      <p class="words"><label class="ink">${sign('bag')}<span>Есть файл от другого мастера</span><input type="file" class="sr" accept=".json,application/json" data-blank="file" /></label></p>
      <h2>Переплёт</h2><p class="soft">С ним приходят буквы, кости и стол на телевизоре.</p>${bindings(books, o.binding)}
      <h2>Кто пойдёт</h2>${companies(books, o.company ?? o.binding)}
      <footer class="blank-foot">${seal({ act: 'begin' }, 'Открыть чистую книгу', 'candle', { big: true, key: 'begin', off: o.busy || !all.length })}<small>Название, переплёт и героев можно сменить потом.</small></footer>`;
  const draw = () => {
    if (!alive) return;
    const book = all.find((x) => x.id === o.binding);
    patch(leaf, page());
    if (book) patch(cover, bound(book, o.title.trim() || 'Своя история'));
    fit(cover);
    markMore(host);
  };
  const start = async () => {
    o.busy = true;
    draw();
    try {
      const [wearing, whose] = await Promise.all([
        openBook(o.binding),
        openBook(o.company ?? o.binding),
      ]);
      const genre = all.find((x) => x.id === o.binding)?.genre ?? '';
      const story = newStory(o.title, bindingOf(wearing, genre), companyOf(whose));
      if (!keepOwnBook(story)) throw new Error('room');
      keepPen(story.id, true);
      keepTab(story.id, 'story');
      pageSound();
      location.hash = `dm-${bookOf(story.id)}`;
    } catch (error) {
      o.busy = false;
      o.said =
        error instanceof Error && error.message === 'room'
          ? 'Браузер не дал записать книгу: в нём нет места или открыто приватное окно.'
          : 'Переплёт не открылся: для первой страницы нужна сеть.';
      draw();
    }
  };
  /** Somebody else's story: it is put on the shelf and opens at its title page. */
  const put = async (field: HTMLInputElement) => {
    const [file] = field.files ?? [];
    field.value = '';
    if (!file) return;
    try {
      const added = await addStoryFile(file);
      if (added) location.hash = `start-${added.book.id}`;
      else o.said = 'В этом файле нет истории.';
    } catch (error) {
      o.said = error instanceof PackError ? error.message : 'Файл не прочитался.';
    }
    draw();
  };
  const onClick = (event: MouseEvent) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-act]');
    const act = target?.dataset['act'];
    if (act === 'begin') void start();
    if (act !== 'pen-binding') return;
    o.binding = target?.dataset['book'] ?? o.binding;
    const book = all.find((x) => x.id === o.binding);
    off();
    off = book ? wear(book) : () => undefined;
    draw();
  };
  const onInput = (event: Event) => {
    const field = event.target;
    if (field instanceof HTMLInputElement && field.type === 'file') {
      void put(field);
      return;
    }
    if (field instanceof HTMLSelectElement) o.company = field.value;
    else if (field instanceof HTMLInputElement) o.title = field.value;
    draw();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) void start();
  };
  host.addEventListener('click', onClick);
  host.addEventListener('input', onInput);
  host.addEventListener('keydown', onKey);
  keepOpen(host);
  watchScroll(host);
  draw();
  if (matchMedia('(pointer: fine)').matches)
    must<HTMLInputElement>(host, '[data-blank="title"]').focus({ preventScroll: true });
  void document.fonts.ready.then(() => {
    fit(cover);
  });
  return () => {
    alive = false;
    off();
    host.removeEventListener('click', onClick);
    host.removeEventListener('input', onInput);
    host.removeEventListener('keydown', onKey);
    host.innerHTML = '';
  };
}
