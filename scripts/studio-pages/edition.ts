import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import { esc, words } from './html.ts';

/**
 * The illustrated edition of the site (`editions/illustrated/`): the studio's pages of every book with
 * the pictures that only the edition has. It is a closed set of documents, everything reachable from
 * its index: a page is the kept one with its pictures put in, any other file is copied. What the
 * repository does not have (a picture for every scene, a figure for every opponent) stays in the edition.
 *
 * The edition's own pictures are bound by name: a scene's plate by its place in the book
 * (`story-art/03-02.webp`, the second scene of the third evening; 00 is the evening), an opponent's
 * figure by `editions/illustrated-figures.json` (file, table edition, entity).
 */
export const EDITION = 'editions/illustrated';
const START = 'campaigns/interface/index.html';
const LINKS = /(?:\b(?:href|src|poster)\s*=\s*["']|url\(["']?|@import\s+["'])([^'")]+)/gi;

type Bound = readonly [file: string, edition: string, key: string];
type Figures = Readonly<Record<string, { foes: readonly Bound[]; figures?: readonly Bound[] }>>;
interface Titled {
  readonly key: string;
  readonly title: string;
}
interface Chapter extends Titled {
  readonly pages: readonly Titled[];
}
interface Shown {
  readonly file: string;
  readonly label: string;
}

const bare = (name: string): string => name.replace(/ \d+$/, '');
const two = (n: number): string => String(n).padStart(2, '0');

export type Made = { readonly text: string } | { readonly copy: string };

export class Edition {
  readonly #root: string;
  readonly #figures: Figures;
  readonly #dirs = new Map<string, string>();

  constructor(root: string) {
    this.#root = root;
    this.#figures = this.#json('editions/illustrated-figures.json') as Figures;
    for (const group of readdirSync(join(root, 'campaigns'), { withFileTypes: true })) {
      if (!group.isDirectory()) continue;
      const base = `campaigns/${group.name}`;
      if (existsSync(join(root, base, 'source'))) this.#dirs.set(group.name, base);
      for (const book of readdirSync(join(root, base), { withFileTypes: true }))
        if (book.isDirectory() && existsSync(join(root, base, book.name, 'source')))
          this.#dirs.set(book.name, `${base}/${book.name}`);
    }
  }

  #json(path: string): unknown {
    return JSON.parse(readFileSync(join(this.#root, path), 'utf8'));
  }

  /** The names of a book's entities today, by table edition and key. */
  #names(book: string): Map<string, string> {
    const names = new Map<string, string>();
    const folder = `fixtures/campaign-library/${book}/packages`;
    for (const file of readdirSync(join(this.#root, folder))) {
      const { entities } = this.#json(`${folder}/${file}`) as {
        entities: { key: string; name: string }[];
      };
      for (const { key, name } of entities) names.set(`${file.replace('.json', '')}/${key}`, name);
    }
    return names;
  }

  /** Figures with today's names; a figure whose opponent left the book takes the name of its kin. */
  #shown(book: string, list: readonly Bound[]): (Shown & { name: string })[] {
    const names = this.#names(book);
    const counts = new Map<string, number>();
    const kin = (key: string): string | undefined => {
      const stem = key.replace(/\d+$/, '');
      const found = [...names].find(([id]) => id.split('/')[1]?.replace(/\d+$/, '') === stem);
      return found && bare(found[1]);
    };
    return list.map(([file, edition, key]) => {
      const name = names.get(`${edition}/${key}`) ?? kin(key);
      if (!name) throw new Error(`${book}: nobody in the book is ${key}`);
      const n = (counts.get(bare(name)) ?? 0) + 1;
      counts.set(bare(name), n);
      return { file, name, label: `${bare(name)} · ${String(n)}` };
    });
  }

  #foes(book: string) {
    return this.#shown(book, this.#figures[book]?.foes ?? []);
  }

  /** A book's plates by evening: the evening's own first, then its scenes. */
  #story(book: string): { title: string; plates: Shown[] }[] {
    const dir = this.#dirs.get(book);
    const folder = dir ? `${dir}/assets/story-art` : `fixtures/${book}-ru/story-art`;
    const source = dir ? `fixtures/campaign-library/${book}` : `fixtures/${book}-ru`;
    const { chapters } = this.#json(`${source}/book.json`) as { chapters: readonly Chapter[] };
    const left = new Set(readdirSync(join(this.#root, EDITION, folder)));
    const story = chapters.map((chapter, n) => ({
      title: `${String(n + 1)}. ${chapter.title}`,
      plates: [chapter, ...chapter.pages].map(({ title }, i) => {
        const name = `${two(n + 1)}-${two(i)}.webp`;
        if (!left.delete(name)) throw new Error(`${book}: no plate ${name} for «${title}»`);
        return { file: `${folder}/${name}`, label: title };
      }),
    }));
    if (left.size) throw new Error(`${book}: plates without a scene: ${[...left].join(', ')}`);
    return story;
  }

  /** The files the studio's workshop took: it left the product, and nothing reads them now. */
  static withoutPackages(page: string): string {
    const link = String.raw`<a [^>]*href="[^"]*\.json"[^>]*>[^<]*<\/a>`;
    return page
      .replace(/<details><summary>Пакеты для импорта[\s\S]*?<\/details>/g, '')
      .replace(/<h2>Игровой комплект<\/h2><p>[\s\S]*?<\/p>/g, '')
      .replace(new RegExp(`<div class="actions">(?:${link})+<\\/div>`, 'g'), '')
      .replace(
        /<li><a [^>]*href="[^"]*\.json"[^>]*>Пакет на (\d+ [а-я]+)<\/a>/g,
        '<li><strong>$1</strong>',
      )
      .replace(new RegExp(` ?${link}`, 'g'), '');
  }

  #session(page: string, dir: string, file: string): string {
    const match = /^(?:session-|sessions\/)(\d+)\.html$/.exec(file);
    if (!match) return page;
    const up = file.startsWith('sessions/') ? '../' : '';
    const evening = Number(match[1]);
    const plate = (i: number) => {
      const path = `${up}assets/story-art/${two(evening)}-${two(i)}.webp`;
      const label = i
        ? `Иллюстрация к сцене ${String(i)}`
        : `Иллюстрация к вечеру ${String(evening)}`;
      return `<figure data-book-plate style="margin:1rem auto;break-inside:avoid"><a href="${path}"><img loading="lazy" src="${path}" alt="${label}" style="display:block;margin:auto;width:auto;height:auto;max-height:20rem;max-width:100%;object-fit:contain;border-radius:.3rem"></a></figure>`;
    };
    let scene = 0;
    const out = page
      .replace(/<main\b[^>]*>/, (tag) => tag + plate(0))
      .replace(
        /<(?:article|section) class="scene"><(?:div|span) class="eyebrow">[^<]*<\/(?:div|span)><h2>[^<]*<\/h2>/g,
        (head) => head + plate(++scene),
      );
    const have = readdirSync(join(this.#root, EDITION, dir, 'assets/story-art')).filter((name) =>
      name.startsWith(`${two(evening)}-`),
    ).length;
    if (have !== scene + 1)
      throw new Error(`${dir}/${file}: ${String(scene)} scenes for ${String(have - 1)} plates`);
    return out;
  }

  #gallery(page: string, book: string, dir: string): string {
    const card = (file: string, label: string) => {
      const href = `../${file.replace(`${dir}/`, '').replace('assets/', '')}`;
      return `<a class="card" href="${href}"><img src="${href}" loading="lazy" alt=""><span>${words(label)}</span></a>`;
    };
    const section = (title: string, cards: readonly string[]) =>
      `<section><h2>${words(title)}</h2><div class="grid">${cards.join('')}</div></section>`;
    const foes = this.#foes(book).map(({ file, label }) => card(file, label));
    const story = this.#story(book).map(({ title, plates }) =>
      section(
        title,
        plates.map(({ file, label }) => card(file, label)),
      ),
    );
    return page
      .replace(/<section><h2>Противники<\/h2>[\s\S]*?<\/section>/, () =>
        section('Противники', foes),
      )
      .replace('</main>', () => `${story.join('')}</main>`);
  }

  /**
   * The two old adventures name every goblin alike and show one picture for all. The edition has one for
   * each: the second card of `goblin-raider.webp` takes `goblin-raider-2.webp`, and its figure too.
   */
  #twins(page: string): string {
    const seen = new Map<string, number>();
    return page.replace(/<article class="entry creature">[\s\S]*?<\/article>/g, (card) => {
      const [, folder = '', name = ''] =
        /<img [^>]*src="\.\.\/\.\.\/([^"]*\/)([^"/]+)\.webp"/.exec(card) ?? [];
      const n = (seen.get(folder + name) ?? 0) + 1;
      seen.set(folder + name, n);
      const own = `${name}-${String(n)}`;
      if (n === 1 || !existsSync(join(this.#root, EDITION, folder, `${own}.webp`))) return card;
      return card
        .replaceAll(`/${name}.webp"`, `/${own}.webp"`)
        .replaceAll(`/${name}--figure.webp"`, `/${own}--figure.webp"`);
    });
  }

  #reference(page: string, book: string): string {
    const dir = this.#dirs.get(book);
    const here = (file: string) => relative('campaigns/interface', file);
    let out = page;
    if (dir) {
      const foes = this.#foes(book);
      out = out.replace(/<article class="entry creature">[\s\S]*?<\/article>/g, (card) => {
        const name = /<h3>([^<]*)<\/h3>/.exec(card)?.[1] ?? '';
        const foe =
          foes.find((f) => words(f.name) === name) ??
          foes.find((f) => words(bare(f.name)) === bare(name));
        if (!foe) return card;
        const src = here(`${dir}/${foe.file}`);
        return card
          .replace(
            /<img [^>]*>|<span class="stamp"[^>]*>[^<]*<\/span>/,
            () => `<img loading="lazy" src="${src}" alt="">`,
          )
          .replace(/<a href="[^"]*">(?=Открыть фигурку)/, () => `<a href="${src}">`);
      });
    }
    if (!dir) out = this.#twins(out);
    const story = this.#story(book);
    const count = story.reduce((n, { plates }) => n + plates.length, 0);
    const body = story
      .map(({ title, plates }) => {
        const cards = plates.map(
          ({ file, label }) =>
            `<a class="entry" href="${here(file)}"><img loading="lazy" src="${here(file)}" alt=""><span>${words(label)}</span></a>`,
        );
        return `<h3>${words(title)}</h3><div class="cards">${cards.join('')}</div>`;
      })
      .join('');
    const at = /<section id="table-maps">[\s\S]*?<\/section>/.exec(out)?.[0];
    if (!at) throw new Error(`${book}: the reference page has no maps`);
    return out
      .replace(
        at,
        () =>
          `${at}\n<section id="story"><h2>Иллюстрации мастера <small>${String(count)}</small></h2>${body}</section>`,
      )
      .replace(
        /<a href="#table-maps">[^<]*<\/a>/,
        (tag) => `${tag}<a href="#story">Иллюстрации мастера</a>`,
      );
  }

  /** One page of the edition from the kept page. */
  page(path: string, text: string): string {
    let out = Edition.withoutPackages(text);
    const reference = /^campaigns\/interface\/(.+)\.html$/.exec(path)?.[1];
    if (reference && reference !== 'index') out = this.#reference(out, reference);
    const own = [...this.#dirs].find(([, dir]) => path.startsWith(`${dir}/`));
    if (own) {
      const [book, dir] = own;
      const file = path.slice(dir.length + 1);
      out = this.#session(out, dir, file);
      if (file === 'assets/table-editions/gallery.html') out = this.#gallery(out, book, dir);
      const foes = () =>
        this.#foes(book)
          .map(
            ({ file: src, label }) =>
              `<img class="art token" src="${src}" alt="${esc(label)}" title="${esc(label)}" loading="lazy">`,
          )
          .join('');
      out = out.replace(
        /(<div class="tokens">)[\s\S]*?(<\/div>)/,
        (_all, a: string, b: string) => a + foes() + b,
      );
      const figures = this.#figures[book]?.figures;
      if (file === 'tokens.html' && figures) {
        const all = this.#shown(book, figures).map(
          ({ file: src, name }) =>
            `<figure class="token"><img class="landscape" src="${src}" alt="${esc(name)}" loading="lazy" style="object-fit:contain"><figcaption>${words(name)}</figcaption></figure>`,
        );
        out = out.replace(
          /<div class="token-grid">[\s\S]*<\/figure><\/div>/,
          () => `<div class="token-grid">${all.join('')}</div>`,
        );
      }
    }
    if (out.includes('.json"')) throw new Error(`${path}: a package is still offered`);
    return out;
  }

  /** Every file of the edition by its path: a page as text, or the file it is a copy of. */
  files(): Map<string, Made> {
    const done = new Map<string, Made>();
    const todo = [START];
    for (let path = todo.pop(); path !== undefined; path = todo.pop()) {
      if (done.has(path)) continue;
      const copy = [path, `${EDITION}/${path}`].find((file) => existsSync(join(this.#root, file)));
      if (!copy) throw new Error(`No file ${path}`);
      if (!/\.(?:html|css)$/.test(path)) {
        done.set(path, { copy });
        continue;
      }
      const kept = readFileSync(join(this.#root, copy), 'utf8');
      const text = path.endsWith('.html') ? this.page(path, kept) : kept;
      done.set(path, { text });
      for (const [, link = ''] of text.matchAll(LINKS)) {
        if (link.startsWith('#') || link.startsWith('data:')) continue;
        const target = decodeURIComponent(link.split(/[?#]/)[0] ?? '');
        todo.push(relative(this.#root, resolve(this.#root, dirname(path), target)));
      }
    }
    return done;
  }
}
