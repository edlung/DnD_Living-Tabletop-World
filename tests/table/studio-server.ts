import { readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { Books, scenesOf, tiesOf } from '../../apps/studio/src/book.ts';
import { Codes } from '../../apps/studio/src/codes.ts';
import { DEFAULT_IMAGE_MODEL, type Painter } from '../../apps/studio/src/images.ts';
import { Ledger } from '../../apps/studio/src/ledger.ts';
import { Maker } from '../../apps/studio/src/maker.ts';
import { createStudio } from '../../apps/studio/src/server.ts';
import { hashOf } from '../../apps/studio/src/secrets.ts';
import { HeroStore } from '../../apps/studio/src/store.ts';
import type { Writer } from '../../apps/studio/src/writer.ts';
import { writeWhole } from '../../apps/studio/src/files.ts';

/**
 * The studio the journeys play through (`playwright.table.config.ts`): the product's own (ADR 0126) in
 * everything but its providers. A painter that hands out pictures of the Lighthouse's own heroes and a
 * writer with one story in a drawer stand in for them: no key, no network, no money.
 */
const PACKS = 'http://127.0.0.1:4620/packs';
const DATA = 'test-results/studio';
/** What the journeys type: a code nobody could be given, on a server only they talk to. */
export const JOURNEY_CODE = 'TEST-CQDE-2222';

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
let painted = 0;
const paint: Painter = async ({ transparent, prompt }) => {
  await wait(400);
  if (prompt.includes('нельзя рисовать')) return { kind: 'refused', micros: 0 };
  const name = transparent ? 'mini-tess' : (['tess', 'mika', 'finn'][painted++ % 3] ?? 'tess');
  const bytes = await readFile(join('apps/table/public/packs/lighthouse/img', `${name}.webp`));
  return { kind: 'image', bytes: new Uint8Array(bytes), micros: 50_000 };
};

const ABOUT =
  'Рыжая коса, синее пальто со множеством карманов, на пальцах чернила. Рисует карты, которые спорят с дорогой. Хочет узнать, куда на самом деле показывает её стрелка.';
const STORY = [
  'Она выросла в доме, где по вечерам латали паруса, и раньше букв выучила узлы. Карты она начала рисовать на обороте старых накладных: сперва двор, потом улицу, потом всё, что было видно с крыши. Соседи смеялись, пока один из них не нашёл по такой карте пропавшую лодку.',
  'Однажды стрелка на её карте повернулась сама и привела к незнакомой двери. За дверью чинили мачту, и ей молча дали подержать доску. Она держала её до темноты, а уходя забыла там карандаш. Вернуться за ним всё не выходило: то дождь, то работа, то просто неловко.',
  'Теперь стрелка опять тянет в ту же сторону. В кармане лежат новая тетрадь, моток бечёвки и второй карандаш, на случай если первый так и не нашёлся. Она застёгивает пальто на все пуговицы и идёт туда, где сегодня будет людно.',
].join('\n\n');

const path = (
  title: string,
  skill: string,
  deeds: readonly string[],
  skills: readonly string[],
) => ({
  ...{ title, skill },
  deed: 'Отдай свою карту тому, кто с тобой спорит, и пройди по его дороге до конца, хотя знаешь другую.',
  effect:
    'Сложи карту и убери её до конца вечера. За это мастер скажет, какая из двух дорог длиннее, чем кажется. Почему она такая, придётся узнать самой.',
  gift: 'Кому ты отдашь свой второй карандаш и какое место попросишь отметить?',
  echo: 'В любом новом месте можешь спросить мастера, откуда сюда приходят чаще всего.',
  afterDeed:
    'Карандаш нашёлся: он лежит на чужом столе, заточенный заново. Спросите, возьмёт ли она его или оставит хозяину.',
  afterSkill:
    'Второй карандаш стал короче первого, и на нём чужие зарубки. Спросите, что она отвечает, когда о них спрашивают.',
  epilogue:
    'Оба карандаша лежат рядом на белом листе. Что она рисует первым и кому показывает рисунок?',
  deedAt: deeds.map((scene) => ({
    scene,
    text: 'Здесь спорят о дороге. Предложите ей отдать карту спорщику и спросите, что она при этом скажет.',
  })),
  skillAt: skills.map((scene) => ({
    scene,
    text: 'Дорог отсюда две, и обе выглядят короткими. Спросите, готова ли она убрать карту до конца вечера.',
  })),
});

const books = new Books(PACKS);
const writer: Writer = {
  most: () => 100_000,
  write: async (ask) => {
    await wait(400);
    // The book is known by its first line; the scenes are the book's own.
    const book = await books.open('lighthouse');
    if (!book) return { kind: 'failed', micros: 0 };
    const keys = scenesOf(book).map((x) => x.key);
    const at = (share: number) => keys[Math.floor(keys.length * share)] ?? '';
    const value =
      ask.effort === 'medium'
        ? { about: ABOUT, story: STORY, tie: tiesOf(book)[0]?.key }
        : {
            bond: 'Карандаш до сих пор лежит на подоконнике, и рядом с ним стоит чашка, которую никто не убирает. При встрече ей скажут, что доска тогда не упала. Не скажут, что ждали её на следующий день.',
            arrival:
              'Она пришла за карандашом и попала на праздник. Дело у неё маленькое: спросить, где та дверь, и не заблудиться.',
            beginning:
              'Утром она выворачивает карманы и считает вещи: тетрадь, бечёвка, карандаш. Одного не хватает. Положите на стол огрызок карандаша. Кому она скажет, что вернулась только за ним?',
            paths: {
              first: path(
                'Идущая по чужой карте',
                'Сложенный лист',
                [at(0.1), at(0.4)],
                [at(0.5), at(0.7)],
              ),
              second: path(
                'Рисующая для других',
                'Второй карандаш',
                [at(0.2), at(0.5)],
                [at(0.6), at(0.8)],
              ),
            },
          };
    const faults = ask.check(value);
    // The stand-in keeps the same rules as the real one: a journey must not teach the page a wrong shape.
    if (faults.length) process.stderr.write(`studio-server: ${faults.join('; ')}\n`);
    return faults.length
      ? { kind: 'failed', micros: 0, problems: faults }
      : { kind: 'written', value, micros: 20_000 };
  },
};

await rm(DATA, { recursive: true, force: true });
const store = new HeroStore(DATA);
await store.ready();
await writeWhole(
  join(DATA, 'codes.json'),
  JSON.stringify([
    {
      ...{ id: 'journeys', name: 'Проверка', hash: hashOf(JOURNEY_CODE.replaceAll('-', '')) },
      ...{ heroes: 500, used: [], made: 0, tokens: [] },
    },
  ]),
);
const codes = new Codes(join(DATA, 'codes.json'));
const ledger = new Ledger(join(DATA, 'ledger.jsonl'), 500_000_000);
const maker = new Maker({
  ...{ store, codes, ledger, books, paint, writer, imageModel: DEFAULT_IMAGE_MODEL },
  log: () => undefined,
});
const server = createStudio({
  ...{ origins: ['http://127.0.0.1:4620'], store, codes, books, maker },
  funded: () => Promise.resolve(true),
  limits: { enterPerHour: 100_000, perMinute: 1_000_000 },
});
server.listen(4622, '127.0.0.1');
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    server.closeAllConnections();
    process.exit(0);
  });
}
