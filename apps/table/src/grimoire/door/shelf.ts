import { activeId, bookOf, groupName, groupOf, groupsOf } from '../../groups.ts';
import { h, icon, must, raw, type Html } from '../../html.ts';
import { savedOnce, unsaved } from '../../keep.ts';
import { saveStateToFile } from '../../keep-file.ts';
import { forgetHero, myHeroes } from '../../my-heroes.ts';
import { nativeApp, scanHero } from '../../native.ts';
import { onUpdated } from '../../offline.ts';
import { AGES, FAMILIES, familyOf, suitsAge } from '../../packs/families.ts';
import { lengthWords, shelfWords, suitsTable, tableWords } from '../../packs/shelf-words.ts';
import { listBooks, type ShelfBook } from '../../packs/library.ts';
import { fold, hasStems } from '../../stem.ts';
import { faceOf, wear } from '../dress.ts';
import { halfKept, keepable, keepBook, keptHere } from '../keep.ts';
import { ink, picture, sign, word } from '../kit.ts';
import { art, coverOf } from '../look.ts';
import { bound } from '../pen/bindings.ts';
import { letters, pictures, wood } from '../ready.ts';
import { plural } from '../../words.ts';
import { cx, keepOpen, markMore, patch, watchScroll } from '../view.ts';
import { blankPage } from './blank.ts';
import { mountDrawer } from './drawer.ts';
import { goingFrom, setGoing } from '../master/past.ts';
import { editions } from './editions.ts';
import { heroesHere, lookForHero, myHero, scanLine, type Mine } from './mine.ts';
import { startedAt, titlePage } from './title.ts';

/**
 * The way in: a bookcase with the grimoire of every campaign on this device (`docs/GRIMOIRE_PLAN.md`,
 * step 6). A book taken from it (`#start-<book>`) opens at its title page: whom to be tonight.
 */
interface Wish {
  words: string;
  /** The youngest player's age, and how many sit down; 0 for any. */
  age: number;
  size: number;
}
/** What the shelf knows beside the books: a table not saved, a newer page, books out of reach. */
interface Case {
  late: boolean;
  /** Whether a file was ever made, and what came of the last press. */
  saved: boolean;
  said: string;
  fresh: boolean;
  readonly away: ReadonlySet<string>;
  readonly mine: Mine;
}

/** The closed book under its own name. */
export const tome = (book: ShelfBook, extra = ''): Html => bound(book, book.title, extra);

const FIRST = 'broken-wheel';
/** So many books stand on one board without a plate for their kind. */
const FEW = 14;

const fits = (book: ShelfBook, wish: Wish): boolean =>
  // For whom a story of one's own is, its master knows.
  (!wish.age || book.source === 'own' || suitsAge(book.audience, wish.age)) &&
  (!wish.size || suitsTable(book.sizes, wish.size) !== null) &&
  (!wish.words || hasStems(fold(shelfWords(book)), fold(wish.words)));

const WE = ['', 'один', 'двое', 'трое', 'четверо', 'пятеро', 'шестеро', 'семеро', 'восьмеро'];

/** A word of the sentence that is chosen from a list. */
const choice = (
  name: 'size' | 'age',
  label: string,
  any: string,
  now: number,
  all: readonly (readonly [number, string])[],
): Html =>
  h`<label class="case-choice"><span>${label}</span><select data-wish="${name}">${[
    [0, any] as const,
    ...all,
  ].map(
    ([value, words]) =>
      h`<option value="${value}" ${value === now ? 'selected' : ''}>${words}</option>`,
  )}</select></label>`;

function finding(books: readonly ShelfBook[], wish: Wish): Html {
  const ages = AGES.filter(
    (age) =>
      books.some((b) => suitsAge(b.audience, age)) && books.some((b) => !suitsAge(b.audience, age)),
  );
  const sizes = [...new Set(books.flatMap((book) => book.sizes ?? []))].sort((x, y) => x - y);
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
    }</div>`;
}

/** What was prepared before the first evening is worth a file as well as what was played. */
const late = (o: Case): Html =>
  o.late
    ? h`<p class="case-late">${o.saved ? 'С последнего сохранения игра изменилась.' : 'Эта игра живёт только в этом браузере.'} ${ink({ act: 'save' }, 'Сохранить в файл', { mark: 'candle' })}</p>`
    : o.said
      ? h`<p class="case-said" role="status">${o.said}</p>`
      : raw('');

/** The book the table stopped at, or the first one to begin with. */
function lyingBook(books: readonly ShelfBook[], o: Case): Html {
  const [last, ...others] = books
    .map((book) => ({ book, at: startedAt(book.id) }))
    .filter((x) => x.at > 0)
    .sort((a, b) => b.at - a.at)
    .map((x) => x.book);
  const begun = others.slice(0, 4);
  // A player's own phone: no evening was ever led here, but a hero was.
  if (!last && myHeroes().length) return myHero(books, o.mine);
  // A shelf never played from offers the story of one evening before all others.
  const first = last || books.length <= FEW ? undefined : books.find((b) => b.id === FIRST);
  if (last) {
    const id = activeId(last.id);
    const groups = groupsOf(last.id);
    const now = groups.length > 1 ? groups.find((x) => x.n === groupOf(id)) : undefined;
    const group = now ? groupName(now) : '';
    return h`<section class="lying" data-k="lying"><a class="lying-book" href="#dm-${id}" aria-label="Открыть: ${last.title}">${tome(last)}</a><div><p class="light">На чём остановились${group ? h`: ${group}` : ''}</p><h2 style="font-family:${raw(faceOf(last))}">${last.title}</h2><p class="words"><a class="ink" href="#dm-${id}"><span>Открыть на закладке</span></a><a class="ink" href="#start-${last.id}"><span>Титульный лист</span></a></p>
      ${begun.length ? h`<p class="words"><b>Ещё начаты:</b> ${begun.map((x) => h`<a class="ink" href="#start-${x.id}"><span>${x.title}</span></a>`)}</p>` : ''}${late(o)}
      ${heroesHere(o.mine)}</div></section>`;
  }
  return first
    ? h`<section class="lying" data-k="first"><a class="lying-book" href="#start-${first.id}" aria-label="Раскрыть: ${first.title}">${tome(first)}</a><div><p class="light">Впервые за этим столом?</p><h2 style="font-family:${raw(faceOf(first))}">${first.title}</h2><p>Целая история на один вечер, для 3–5 игроков. С неё легче всего начать.</p><p class="words"><a class="ink" href="#start-${first.id}"><span>Раскрыть книгу</span></a></p>${late(o)}</div></section>`
    : o.late
      ? h`<section class="case-alone" data-k="late">${late(o)}</section>`
      : raw('');
}

const stand = (book: ShelfBook, away: boolean): Html =>
  h`<li data-k="${book.id}"><a href="#start-${book.id}" class="${cx('stand', away && 'is-away')}" title="${[book.audience, tableWords(book.sizes), lengthWords(book)].filter(Boolean).join(', ')}">${tome(book, startedAt(book.id) ? 'has-ribbon' : '')}<small>${away ? 'нужна сеть' : (book.audience ?? '')}</small>${away ? '' : h`<em>${tableWords(book.sizes)}${lengthWords(book) ? h`<br />${lengthWords(book)}` : ''}</em>`}</a></li>`;

/** The master's own stories, and a blank book to begin one (ADR 0124). */
function ownRow(own: readonly ShelfBook[], asked: boolean): Html {
  if (!own.length)
    return asked
      ? raw('')
      : h`<section class="lying case-blank" data-k="row-own"><a class="blank-book" href="#start-new" aria-label="Начать свою историю">${picture(art('l-blank'))}</a><div><h2>Своя история</h2><p>Чистая книга: пишете вы, а места, люди и враги уже нарисованы. Телевизор, телефоны и бои работают в ней как в любой другой.</p><p class="words"><a class="ink" href="#start-new"><span>Начать свою историю</span></a></p></div></section>`;
  return h`<section class="case-row" data-k="row-own"><h2>Ваши истории</h2><ul class="boards">${own.map((book) => stand(book, false))}${asked ? '' : h`<li data-k="blank"><a href="#start-new" class="blank-book"><b>Начать новую</b>${picture(art('l-blank'))}</a></li>`}</ul></section>`;
}

/** Heroes on their way to another book (ADR 0122): the shelf waits for one to be taken. */
function going(books: readonly ShelfBook[]): Html {
  const from = books.find((book) => book.id === bookOf(goingFrom() ?? ''));
  return from
    ? h`<section class="case-going" data-k="going" role="status"><div><h2>Куда дальше?</h2><p>Герои книги «${from.title}» собрались в дорогу. Возьмите с полки книгу, в которую они пойдут.</p></div>${ink({ act: 'stay' }, 'Остаться дома')}</section>`
    : raw('');
}

/** LTW Player opens only players' sheets; a story needs one book of the site at least to take from. */
const canWrite = (books: readonly ShelfBook[]): boolean =>
  nativeApp() !== 'player' && books.some((book) => book.source === 'app');

function shelves(books: readonly ShelfBook[], wish: Wish, o: Case): Html {
  const asked = wish.words || wish.age || wish.size;
  // Books written for so many come first; at a smaller one somebody sits down with a hero of their own.
  const all = books.filter((book) => fits(book, wish));
  const small = wish.size ? all.filter((x) => suitsTable(x.sizes, wish.size) === 'own') : [];
  const own = all.filter((x) => x.source === 'own');
  const found = [...all.filter((x) => !small.includes(x)), ...small].filter(
    (x) => !own.includes(x),
  );
  return h`<div class="door"><main class="${cx('case scroll', Boolean(asked) && 'is-asked')}" tabindex="0" aria-label="Полка">
    <header class="case-top"><h1>Книги</h1>${finding(books, wish)}<a class="ink case-key" href="#start-drawer">${sign('key')}<span>Ящик</span></a></header>
    <div class="case-body">
    ${o.fresh ? h`<p class="case-fresh" role="status">Книга обновилась. ${ink({ act: 'fresh' }, 'Открыть заново')} Всё, что было за столом, останется.</p>` : ''}
    ${going(books)}${small.length ? h`<p class="case-note" role="note">${small.length === found.length ? 'Эти книги написаны на меньший стол' : 'Среди них есть книги на меньший стол'}: кому не хватит героя, тот сядет со своим.</p>` : ''}
    ${asked || goingFrom() ? '' : h`${scanLine()}${lyingBook(books, o)}`}
    ${canWrite(books) ? ownRow(own, Boolean(asked)) : ''}${(found.length > FEW
      ? FAMILIES
      : [null]
    ).map((family) => {
      const row = found.filter((book) => !family || familyOf(book.genre ?? '') === family.id);
      if (!row.length) return raw('');
      return h`<section class="case-row" data-k="row-${family?.id ?? 'all'}">${family ? h`<h2>${family.name}</h2>` : ''}<ul class="boards">${row.map((book) => stand(book, o.away.has(book.id)))}</ul></section>`;
    })}
    ${
      found.length || own.length
        ? ''
        : books.length
          ? h`<p class="case-none">Такой книги на полке нет. ${word({ act: 'all' }, 'Показать все', false)}</p>`
          : h`<p class="case-none">Полка пока пуста. Книгу из файла ставят на неё через ящик внизу.</p>`
    }
    ${asked && found.length + own.length ? h`<p class="sr" role="status">Нашлось: ${found.length + own.length} ${plural(found.length + own.length, 'книга', 'книги', 'книг')}</p>` : ''}${asked ? '' : editions()}
    <footer class="case-foot"><a class="case-drawer" href="#start-drawer">${picture(art('case-drawer'))}<span><b>Ящик стола</b><small>Сохранить игру, играть без интернета</small></span></a></footer>
  </div></main></div>`;
}

/** So many covers a large window shows at once. */
const IN_SIGHT = 16;

/** Everything a page of the way in needs is read first; what comes back draws it at once. */
export async function openDoor(): Promise<(host: HTMLElement) => () => void> {
  const books = await listBooks();
  await Promise.all([
    letters("'LTW Gotik'"),
    pictures([...wood(), ...books.slice(0, IN_SIGHT).map((book) => coverOf(book.id))]),
  ]);
  const asked = decodeURIComponent(location.hash).replace(/^#start-?/, '');
  if (asked === 'drawer') return (host) => mountDrawer(host, books);
  if (asked === 'new' && canWrite(books)) return (host) => blankPage(host, books);
  const open = books.find((book) => book.id === asked);
  if (open) {
    const page = await titlePage(open);
    return (host) => {
      const off = wear(open);
      document.title = open.title;
      const leavePage = page(host);
      return () => {
        leavePage();
        off();
      };
    };
  }
  return (host) => mountShelf(host, books);
}

function mountShelf(host: HTMLElement, books: readonly ShelfBook[]): () => void {
  const wish: Wish = { words: '', age: 0, size: 0 };
  const mine: Mine = { look: null, drop: null };
  const o: { -readonly [K in keyof Case]: Case[K] } = {
    ...{ late: unsaved(), saved: savedOnce(), said: '', fresh: false },
    ...{ away: new Set<string>(), mine },
  };
  host.innerHTML = '<div class="door-host"></div>';
  const root = must<HTMLElement>(host, '.door-host');
  let alive = true;
  const draw = () => {
    if (!alive) return;
    patch(root, shelves(books, wish, o));
    fit(root);
    markMore(root);
  };
  const onInput = (event: Event) => {
    const field = event.target;
    if (field instanceof HTMLSelectElement)
      wish[field.dataset['wish'] === 'age' ? 'age' : 'size'] = Number(field.value);
    else if (field instanceof HTMLInputElement) wish.words = field.value.trim();
    else return;
    draw();
  };
  const onClick = (event: MouseEvent) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-act]');
    const act = target?.dataset['act'];
    if (act === 'hero') {
      location.hash = target?.dataset['link'] ?? '';
      return;
    }
    if (act === 'scan') {
      scanHero();
      return;
    }
    if (act === 'stay') setGoing(null);
    else if (act === 'forget') {
      const key = target?.dataset['key'] ?? '';
      const [campaign = '', hero = ''] = key.split(':');
      if (mine.drop === key) forgetHero(campaign, hero);
      mine.drop = mine.drop === key ? null : key;
    } else if (act === 'all') {
      Object.assign(wish, { words: '', age: 0, size: 0 } satisfies Wish);
      const field = root.querySelector<HTMLInputElement>('[data-find]');
      if (field) field.value = '';
      for (const list of root.querySelectorAll('select')) list.value = '0';
    } else if (act === 'save') {
      saveStateToFile();
      Object.assign(o, { late: unsaved(), saved: true });
      o.said = 'Сохранено. Файл лежит там, куда браузер складывает загрузки.';
    } else if (act === 'fresh') location.reload();
    else return;
    draw();
  };
  // Without a network a book that was not kept cannot be opened: it says so where it stands.
  const onNetwork = async () => {
    const away = new Set<string>();
    if (!navigator.onLine)
      for (const book of books) if (keepable(book) && !(await keptHere(book))) away.add(book.id);
    o.away = away;
    draw();
  };
  const onLine = () => void onNetwork();
  window.addEventListener('online', onLine);
  window.addEventListener('offline', onLine);
  root.addEventListener('input', onInput);
  root.addEventListener('click', onClick);
  watchScroll(root);
  keepOpen(root);
  draw();
  lookForHero(mine, books, draw);
  if (!navigator.onLine) onLine();
  // What the last visit did not finish downloading goes on from here, whichever book is opened next.
  else
    for (const book of books)
      void halfKept(book).then((half) => {
        if (half && alive) void keepBook(book);
      });
  const offUpdated = onUpdated(() => {
    o.fresh = true;
    draw();
  });
  void document.fonts.ready.then(() => {
    fit(root);
  });
  return () => {
    alive = false;
    offUpdated();
    window.removeEventListener('online', onLine);
    window.removeEventListener('offline', onLine);
    host.innerHTML = '';
  };
}

/** A name that runs past its panel is tooled a little smaller. */
export function fit(root: HTMLElement): void {
  for (const name of root.querySelectorAll<HTMLElement>('.tome b')) {
    name.style.removeProperty('--fit');
    for (let k = 1; k > 0.55 && name.scrollHeight > name.clientHeight + 1; k -= 0.06)
      name.style.setProperty('--fit', k.toFixed(2));
  }
}
