import { checkLine, type Probe } from '../../check/verdict.ts';
import { probeAll } from '../../check/probes.ts';
import { clearDiary, note, readDiary, saveDiaryToFile } from '../../diary/diary.ts';
import { summary } from '../../diary/log.ts';
import { h, must, type Html } from '../../html.ts';
import { keeping, markSaved, savedOnce, unsaved, type Keeping } from '../../keep.ts';
import { saveStateToFile } from '../../keep-file.ts';
import { PackError } from '../../packs/format.ts';
import { addBook, type ShelfBook } from '../../packs/library.ts';
import { addStoryFile, readStoryFile } from '../../story/file.ts';
import {
  bringBack,
  stateCopies,
  takeCopy,
  type CopyReason,
  type StateCopy,
} from '../../packs/state-copies.ts';
import { loadState, peekState, StateFileError } from '../../packs/state-file.ts';
import {
  canKeepByCode,
  cleanCode,
  codeWords,
  myCode,
  putTable,
  TableCodeError,
  takeTable,
} from '../../remote/table-code.ts';
import { plural } from '../../words.ts';
import { ink, ornament, seal, sign } from '../kit.ts';
import { keptHere } from '../keep.ts';
import { drawerSound } from '../sounds.ts';
import { cx, keepOpen, markMore, patch, watchScroll } from '../view.ts';
import { deviceVerdicts } from './device.ts';
import { tome } from './shelf.ts';

/**
 * The drawer under the bookcase (`#start-drawer`): the table's housekeeping, one sheet. The game
 * saved to a file and brought back, the copies the device takes by itself, the table under a code on
 * the site's server, the books that open without the internet, a book from a file, what this device
 * is good for, the diary for whoever looks into a fault.
 */
const REASON: Readonly<Record<CopyReason, string>> = {
  evening: 'перед вечером',
  load: 'перед загрузкой',
  restore: 'перед возвратом копии',
  group: 'перед тем, как убрать группу',
};
const STANDS: Readonly<Record<Keeping, string>> = {
  app: 'Игра хранится в приложении на этом устройстве.',
  kept: 'Игра хранится в этом браузере, и он обещал её не стирать.',
  'home-screen':
    'Игра хранится в этом браузере. Safari стирает её через 7 дней без захода: добавьте книгу на экран «Домой» и сохраняйте игру в файл после вечера.',
  'may-clear':
    'Игра хранится в этом браузере. Он может стереть её, когда на устройстве мало места: сохраняйте игру в файл после вечера.',
};
const day = (at: number): string =>
  new Date(at).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
const told = (error: unknown, else_: string): string =>
  error instanceof StateFileError || error instanceof PackError || error instanceof TableCodeError
    ? error.message
    : else_;

/** A table read from a file or by a code, waiting for the master's word. */
interface Waiting {
  readonly text: string;
  readonly from: string;
}
interface Drawer {
  stands: Keeping | null;
  copies: readonly StateCopy[];
  kept: readonly ShelfBook[];
  probes: readonly Probe[] | null;
  checking: boolean;
  waiting: Waiting | null;
  /** The copy whose return was asked for once. */
  copy: number | null;
  /** The diary to be wiped was asked for once. */
  wipe: boolean;
  said: Partial<Record<'game' | 'code' | 'book' | 'diary', string>>;
}

const line = (at: string | undefined): Html =>
  h`<p class="drawer-said" role="status" aria-live="polite">${at ?? ''}</p>`;
const asks = (words: Html, yes: string, act: string): Html =>
  h`<div class="drawer-asks" role="group"><p>${words}</p><p class="words">${ink({ act }, yes, { extra: 'main' })}${ink({ act: 'x-no' }, 'Оставить как есть')}</p></div>`;

function game(o: Drawer): Html {
  return h`<section data-k="game"><h2>${sign('candle')}Сохранить игру</h2>
    <p class="soft">${o.stands ? STANDS[o.stands] : ''}</p>
    <div class="do1">${seal({ act: 'x-save' }, 'Сохранить в файл', 'candle', { big: true })}</div>
    <p class="${cx('drawer-state', unsaved() && 'is-late')}">${
      unsaved()
        ? savedOnce()
          ? 'С последнего сохранения стол изменился.'
          : 'В файл эту игру ещё не сохраняли.'
        : savedOnce()
          ? 'Всё, что было за столом, уже в файле.'
          : o.said.game
            ? ''
            : 'За столом ещё ничего не было: сохранять пока нечего.'
    }</p>
    <p class="words"><label class="ink">${sign('turn')}<span>Вернуть игру из файла</span><input type="file" class="sr" accept=".json,application/json" data-x="load" /></label></p>
    ${line(o.said.game)}
    ${o.waiting ? asks(h`<b>${o.waiting.from}</b> Она займёт место той, что сейчас на этом устройстве. Нынешняя останется среди копий.`, 'Вернуть эту игру', 'x-load') : ''}
    ${
      o.copies.length
        ? h`<details data-k="copies"><summary>Копии, которые книга делает сама: ${o.copies.length}</summary><ul class="drawer-list">${o.copies.map(
            (copy) =>
              h`<li data-k="c-${copy.at}"><span>${day(copy.at)}<small>${REASON[copy.reason]}</small></span>${ink({ act: 'x-copy', data: { at: copy.at } }, o.copy === copy.at ? 'Точно вернуть?' : 'Вернуть')}</li>`,
          )}</ul></details>`
        : ''
    }
    ${canKeepByCode() ? byCode(o) : ''}</section>`;
}

function byCode(o: Drawer): Html {
  const code = myCode();
  return h`<details data-k="code"><summary>Перенести на другое устройство</summary>
    <p>Книга положит игру на сервер сайта под замок и даст код. На другом устройстве наберите этот код здесь же. Без кода игру не прочтёт никто, и мы тоже: запишите его.</p>
    <p class="words">${ink({ act: 'x-put' }, code ? 'Положить свежую' : 'Положить и получить код', { mark: 'key' })}</p>
    ${code ? h`<p>Ваш код: <b class="drawer-code">${codeWords(code)}</b></p>` : ''}
    <form class="pen" data-send="x-take"><label for="take-code">Код с другого устройства</label><input id="take-code" name="code" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" />${ink({ act: 'x-take' }, 'Найти игру', { mark: 'key' })}</form>
    ${line(o.said.code)}</details>`;
}

function away(o: Drawer): Html {
  return h`<section data-k="away"><h2>${sign('camp')}Играть без интернета</h2>
    ${
      o.kept.length
        ? h`<p>${o.kept.length === 1 ? 'Эта книга откроется' : `Эти ${String(o.kept.length)} ${plural(o.kept.length, 'книга', 'книги', 'книг')} откроются`} и без сети: сцены, стол на втором экране и кости.</p><ul class="drawer-books">${o.kept.map((book) => h`<li data-k="k-${book.id}"><a href="#start-${book.id}" aria-label="${book.title}">${tome(book)}</a></li>`)}</ul>`
        : h`<p>Пока ни одна книга не сохранена на этом устройстве.</p>`
    }
    <p class="soft">Книга сохраняется сама, когда вы её раскрываете. Телефонам игроков сеть нужна всё равно.</p></section>`;
}

const device = (o: Drawer): Html =>
  h`<section data-k="device"><h2>${sign('table')}Это устройство</h2>
    ${
      o.probes
        ? deviceVerdicts(o.probes)
        : h`<p>Годится ли этот экран для книги, для стола и для листа игрока.</p>`
    }
    <p class="words">${ink({ act: 'x-check' }, o.checking ? 'Проверяю…' : o.probes ? 'Проверить ещё раз' : 'Проверить', { mark: 'eye', off: o.checking })}</p></section>`;

const more = (o: Drawer): Html => {
  const { count, errors } = summary(readDiary());
  return h`<section data-k="more"><h2>${sign('letter')}Книга из файла</h2>
    <p>Друг-мастер прислал свою историю или книгу? Она встанет на полку рядом с остальными.</p>
    <p class="words"><label class="ink">${sign('bag')}<span>Поставить на полку</span><input type="file" class="sr" accept=".ltwbook,.json,application/json" data-x="add" /></label></p>${line(o.said.book)}
    <details data-k="diary"><summary>Если что-то сломалось</summary>
      <p>Устройство помнит, какие страницы открывались и где случился сбой: записей ${count}, сбоев ${errors}. Того, что вы пишете, там нет, и сам дневник никуда не уходит.</p>
      <form class="pen" data-send="x-note"><label for="diary-note">Что было не так</label><input id="diary-note" name="note" maxlength="300" autocomplete="off" />${ink({ act: 'x-note' }, 'Дописать в дневник', { mark: 'quill' })}</form>
      <p class="words">${ink({ act: 'x-diary' }, 'Сохранить дневник в файл')}${ink({ act: 'x-wipe' }, o.wipe ? 'Точно стереть?' : 'Стереть дневник')}</p>${line(o.said.diary)}</details></section>`;
};

const sheet = (o: Drawer): Html =>
  h`<a class="back ink" href="#start">${sign('turn')}<span>К полке</span></a>
  <main class="drawer-sheet"><header><h1>Ящик стола</h1>${ornament('line')}</header>
    <div class="drawer-parts scroll" tabindex="0" aria-label="Что в ящике"><div class="drawer-cols"><div>${game(o)}${away(o)}</div><div>${more(o)}${device(o)}</div></div></div></main>`;

export function mountDrawer(host: HTMLElement, books: readonly ShelfBook[]): () => void {
  document.title = 'Ящик стола';
  const o: Drawer = {
    stands: null,
    copies: [],
    kept: [],
    probes: null,
    checking: false,
    waiting: null,
    copy: null,
    wipe: false,
    said: {},
  };
  host.innerHTML = '<div class="door is-drawer"></div>';
  const root = must<HTMLElement>(host, '.door');
  let alive = true;
  const draw = () => {
    if (!alive) return;
    patch(root, sheet(o));
    markMore(root);
  };
  const look = async () => {
    o.copies = await stateCopies();
    draw();
  };
  const load = async (text: string) => {
    o.waiting = null;
    await takeCopy('load');
    try {
      loadState(localStorage, text);
      o.said.game = 'Игра вернулась. Прежняя лежит среди копий.';
    } catch (error) {
      o.said.game = told(error, 'Файл не прочитался.');
    }
    await look();
  };
  const offer = (text: string, from: string) => {
    const { saved } = peekState(text);
    o.waiting = { text, from: `${from}${saved ? ` от ${day(Date.parse(saved))}` : ''}.` };
  };
  const press = async (act: string, target: HTMLElement): Promise<void> => {
    const copy = act === 'x-copy' ? Number(target.dataset['at']) : null;
    if (act !== 'x-wipe') o.wipe = false;
    if (copy === null) o.copy = null;
    switch (act) {
      case 'x-save':
        saveStateToFile();
        o.said.game = 'Файл сохранён. Он лежит там, куда браузер складывает загрузки.';
        break;
      case 'x-load':
        if (o.waiting) await load(o.waiting.text);
        break;
      case 'x-no':
        o.waiting = null;
        o.said.game = 'Всё осталось как было.';
        break;
      case 'x-copy':
        if (o.copy !== copy) {
          o.copy = copy;
          break;
        }
        o.copy = null;
        o.said.game =
          (await bringBack(copy ?? 0)) === null
            ? 'Копия не нашлась.'
            : 'Стол стал таким, каким был тогда. То, что было сейчас, тоже среди копий.';
        await look();
        break;
      case 'x-put':
        o.said.code = 'Кладу…';
        draw();
        o.said.code = await putTable()
          .then(() => {
            markSaved(Date.now());
            return 'Игра лежит на сервере. Код выше: запишите его.';
          })
          .catch((error: unknown) => told(error, 'Не получилось. Проверьте сеть.'));
        break;
      case 'x-check':
        o.checking = true;
        draw();
        o.probes = await probeAll();
        o.checking = false;
        note('check', checkLine(o.probes));
        break;
      case 'x-diary':
        saveDiaryToFile();
        o.said.diary = 'Дневник сохранён в файл. Перешлите его тому, кто разбирается.';
        break;
      case 'x-wipe':
        if (o.wipe) {
          clearDiary();
          o.said.diary = 'Дневник чист.';
        }
        o.wipe = !o.wipe;
        break;
      default:
        return;
    }
    draw();
  };
  const onClick = (event: MouseEvent) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-act]');
    if (!target) return;
    const form = target.closest('form');
    if (form) {
      send(form);
      return;
    }
    void press(target.dataset['act'] ?? '', target);
  };
  const send = (form: HTMLFormElement) => {
    const field = must<HTMLInputElement>(form, 'input');
    const typed = field.value.trim();
    if (form.dataset['send'] === 'x-note') {
      if (!typed) return;
      note('note', typed);
      field.value = '';
      o.said.diary = 'Записано.';
      draw();
      return;
    }
    const code = cleanCode(typed);
    if (!code) {
      o.said.code = 'В коде шестнадцать знаков, четыре по четыре.';
      draw();
      return;
    }
    o.said.code = 'Ищу…';
    draw();
    void takeTable(code)
      .then((text) => {
        offer(text, 'По коду нашлась игра');
        o.said.code = 'Нашлась. Ответьте выше: вернуть её или оставить как есть.';
      })
      .catch((error: unknown) => {
        o.said.code = told(error, 'Игра не нашлась.');
      })
      .then(draw);
  };
  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    send(event.target as HTMLFormElement);
  };
  const onChange = (event: Event) => {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (input.type !== 'file' || !file) return;
    const what = input.dataset['x'];
    input.value = '';
    if (what === 'load')
      void file
        .text()
        .then((text) => {
          if (readStoryFile(text)) {
            o.said.game =
              'В этом файле история, а не игра. Её ставят на полку ниже: «Книга из файла».';
            return;
          }
          offer(text, 'В файле игра');
          delete o.said.game;
        })
        .catch((error: unknown) => {
          o.said.game = told(error, 'Файл не прочитался.');
        })
        .then(draw);
    else
      void addStoryFile(file)
        .then(async (story) => {
          if (story) {
            o.said.book = story.had
              ? `«${story.book.title}» уже стоит на вашей полке, точно такая же.`
              : `«${story.book.title}» стоит на полке, среди ваших историй.`;
            return;
          }
          const book = await addBook(file);
          o.said.book = `«${book.title}» стоит на полке.`;
          o.kept = [...o.kept.filter((x) => x.id !== book.id), { ...book, source: 'device' }];
        })
        .catch((error: unknown) => {
          o.said.book = told(error, 'Книга не встала на полку.');
        })
        .then(draw);
  };
  root.addEventListener('click', onClick);
  root.addEventListener('submit', onSubmit);
  root.addEventListener('change', onChange);
  keepOpen(root);
  watchScroll(root);
  draw();
  must<HTMLElement>(root, '.drawer-parts').focus({ preventScroll: true });
  drawerSound();
  void look();
  void keeping().then((state) => {
    o.stands = state;
    draw();
  });
  void Promise.all(books.map(async (book) => ((await keptHere(book)) ? book : null))).then(
    (all) => {
      o.kept = all.filter((book) => book !== null);
      draw();
    },
  );
  return () => {
    alive = false;
    host.innerHTML = '';
  };
}
