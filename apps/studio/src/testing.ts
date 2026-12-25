import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import sharp from 'sharp';

import { Books, scenesOf, type Book } from './book.ts';
import { Codes } from './codes.ts';
import { DEFAULT_IMAGE_MODEL, type ImageAsk, type Painter } from './images.ts';
import { Ledger } from './ledger.ts';
import { Maker } from './maker.ts';
import { HeroStore } from './store.ts';
import type { Who } from './types.ts';
import type { WriteAsk, WriteAnswer } from './writer.ts';

/** A small book with a secret in every place a secret can lie, and a studio whose providers are stand-ins. */
export const SECRET = 'ТАЙНА';
const page = (key: string, more = '') => ({
  ...{
    key,
    title: `Сцена ${key}`,
    place: 'yard',
    text: `Что происходит. ${SECRET} сцены. ${more}`,
  },
  ...{
    readAloud: 'Двор пуст.',
    choices: [`Выбор. ${SECRET} выбора.`],
    people: [{ person: 'rada' }],
  },
});
export const BOOK: Book = {
  ...{ id: 'little-book', title: 'Малая книга', genre: 'Сказка', audience: '10+' },
  brief: {
    ...{ intent: 'Кто-то уносит свет.', tone: 'Тёплый' },
    ...{ setting: `${SECRET} замысла`, include: [`${SECRET} списка`], exclude: ['жестокость'] },
  },
  world: { worldName: 'Дол', opening: 'В долине гаснут окна.' },
  places: {
    yard: {
      key: 'yard',
      name: 'Двор',
      description: 'Колодец и лавка. Калитка скрипит. Под лавкой люк.',
    },
    tower: { key: 'tower', name: 'Башня', description: `${SECRET} башни.` },
  },
  people: [
    {
      ...{
        key: 'rada',
        name: 'Рада Лис',
        look: 'Заштопанные локти.',
        public: 'Варит суп для всех.',
      },
      ...{ want: `${SECRET} желания`, secret: `${SECRET} Рады`, knows: [`${SECRET} знания`] },
      boundary: `${SECRET} границы`,
    },
    { key: 'elsa', name: 'Эльса', look: `${SECRET} облика`, public: `${SECRET} конца` },
  ],
  heroes: [
    {
      ...{ key: 'finn', name: 'Финн Лист', description: 'Дворф с медной бородой.' },
      ...{ img: { src: 'img/finn.webp' }, mini: { src: 'img/mini-finn.webp' } },
    },
  ],
  chapters: [
    {
      ...{ number: 1, title: 'Первый', place: 'yard', goal: `${SECRET} вечера`, people: ['rada'] },
      ...{
        readAloud: 'Колесо скрипит.',
        pages: ['a1', 'a2', 'a3', 'a4', 'a5'].map((x) => page(x)),
      },
    },
    {
      number: 2,
      title: 'Второй',
      place: 'yard',
      people: ['rada'],
      pages: [page('b1'), page('b2')],
    },
    {
      number: 3,
      title: 'Третий',
      place: 'tower',
      people: ['elsa'],
      pages: ['c1', 'c2', 'c3'].map((x) => page(x)),
    },
  ],
  growth: {
    heroes: {
      finn: {
        beginning: `${SECRET} начала`,
        paths: [
          {
            title: 'Идущий последним',
            skill: 'По спинам видно',
            deed: 'Отдай мел.',
            effect: 'Иди последним.',
          },
        ],
      },
    },
  },
};
export const WHO: Who = {
  ...{ name: 'Мирон Ключ', gender: 'm', build: 'rogue-scout', trade: 'Плут, разведчик' },
  ...{ look: 'Связка ключей на шее.', idea: 'Боится запертых дверей.', tie: 'rada' },
};

const sentence = 'Он чинил замки и помнил каждую дверь, за которой его ждали. ';
export const STORY = {
  about:
    'Сутулый, с седыми висками и связкой ключей на шее. Чинит чужие замки и смотрит, как дверь открывается изнутри. Хочет вернуть один долг.',
  story: sentence.repeat(14).trim(),
  tie: 'rada',
};
const path = (title: string, skill: string, deeds: string[], skills: string[]) => ({
  ...{ title, skill },
  deed: 'Открой то, что кто-то держит запертым, и скажи вслух, что отвечаешь за открытое.',
  effect:
    'Положи на стол один ключ: до конца приключения он не твой. Одна запертая вещь откроется, а закрыть её назад будет нельзя.',
  gift: 'Кому ты отдашь один ключ со связки и что попросишь открыть?',
  echo: 'В любом месте можешь спросить мастера, как эта дверь открывается изнутри.',
  afterDeed:
    'Щеколда в кармане стучит о ключи громче обычного. Спросите игрока, куда Мирон прячет руку.',
  afterSkill:
    'Связка на шее стала легче, и щеколда легла на свободное место. Что он думает об этом вслух?',
  epilogue: 'Щеколда счищена мелом и блестит. С какой стороны двери Мирон её привинтит?',
  deedAt: deeds.map((scene) => ({
    scene,
    text: 'Здесь стоит ларь, который никто не решается открыть. Спросите, возьмётся ли Мирон.',
  })),
  skillAt: skills.map((scene) => ({
    scene,
    text: 'Дверь закрыта с той стороны. Спросите Мирона, положит ли он ключ на стол.',
  })),
});
export const PATHS = {
  bond: 'Рада помнит его ключи: они звякали всякий раз, когда он вздрагивал. Щеколду она подпёрла ложкой и привыкла. При встрече спросит, ел ли он сегодня, и не скажет, что ждала.',
  arrival:
    'Мирон спустился раньше остальных и сразу идёт к калитке: проверить, как она открывается изнутри.',
  beginning:
    'На кухне пахнет луком. Мирон смотрит на дверь: щеколда держится на одном гвозде. Положите на стол ржавую щеколду. Что Мирон скажет хозяйке у порога?',
  paths: {
    first: path('Связка на шее', 'Один ключ на стол', ['a1', 'b1'], ['a4', 'c1']),
    second: path('Щеколда на двери', 'Засов изнутри', ['a2', 'a5'], ['b2', 'c2']),
  },
};

export interface Seen {
  readonly images: ImageAsk[];
  readonly texts: WriteAsk[];
}
export interface Stand {
  paint?: Painter;
  write?: (ask: WriteAsk) => Promise<WriteAnswer>;
  limit?: number;
}
const picture = (alpha: number): Promise<Buffer> =>
  sharp({
    create: { width: 40, height: 60, channels: 4, background: { r: 90, g: 60, b: 30, alpha } },
  })
    .extend({ top: 6, bottom: 6, left: 6, right: 6, background: { r: 0, g: 0, b: 0, alpha } })
    .png()
    .toBuffer();
const figure = (): Promise<Buffer> =>
  sharp({
    create: { width: 40, height: 60, channels: 4, background: { r: 90, g: 60, b: 30, alpha: 1 } },
  })
    .extend({ top: 6, bottom: 6, left: 6, right: 6, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

export async function studio(stand: Stand = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'studio-'));
  const seen: Seen = { images: [], texts: [] };
  const store = new HeroStore(dir);
  await store.ready();
  const codes = new Codes(join(dir, 'codes.json'));
  const ledger = new Ledger(join(dir, 'ledger.jsonl'), stand.limit ?? 50_000_000);
  const sample = new Uint8Array(
    await sharp(await picture(1))
      .webp()
      .toBuffer(),
  );
  const books = new Books('https://books.test/packs', ((url: string) =>
    Promise.resolve(
      url.endsWith('/little-book/book.json')
        ? new Response(JSON.stringify(BOOK))
        : url.endsWith('.webp')
          ? new Response(sample)
          : new Response(null, { status: 404 }),
    )) as unknown as typeof fetch);
  const log: Record<string, unknown>[] = [];
  const maker = new Maker({
    ...{ store, codes, ledger, books, imageModel: DEFAULT_IMAGE_MODEL },
    paint: async (ask) => {
      seen.images.push(ask);
      if (stand.paint) return stand.paint(ask);
      const bytes = new Uint8Array(await (ask.transparent ? figure() : picture(1)));
      return { kind: 'image', bytes, micros: 50_000 };
    },
    writer: {
      most: () => 100_000,
      write: (ask) => {
        seen.texts.push(ask);
        if (stand.write) return stand.write(ask);
        const value = ask.effort === 'medium' ? STORY : PATHS;
        const problems = ask.check(value);
        return Promise.resolve(
          problems.length
            ? { kind: 'failed', micros: 0, problems }
            : { kind: 'written', value, micros: 20_000 },
        );
      },
    },
    log: (line) => log.push({ ...line }),
  });
  const { id: code, code: words } = await codes.add('Стол', 2);
  /** Waits until nothing is being made for the hero. */
  const settled = async (id: string) => {
    for (let i = 0; i < 400; i += 1) {
      const hero = await store.get(id);
      if (hero && !Object.values(hero.jobs).some((job) => job.state === 'busy')) return hero;
      await new Promise((done) => setTimeout(done, 5));
    }
    throw new Error('testing: the job never ended');
  };
  return { dir, seen, store, codes, ledger, books, maker, code, words, log, settled };
}
export const scenes = scenesOf(BOOK);
