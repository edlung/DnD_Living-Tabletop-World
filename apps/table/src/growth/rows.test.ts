import { describe, expect, it } from 'vitest';

import {
  canChoose,
  canWrite,
  heroStage,
  lostWords,
  merge,
  moveOf,
  newer,
  pactStage,
  part,
  readOwn,
  readRows,
  stepsIn,
  take,
  type Step,
} from './rows.ts';
import { MEMO_MAX, pairKey, type Growth, type GrowthPath, type GrowthRows } from './types.ts';

const path = (key: string): GrowthPath => ({
  key,
  title: key,
  deed: 'Поступок',
  skill: 'Приём',
  effect: 'Что даёт',
  gift: 'Кому?',
  echo: 'Навсегда',
  threads: ['а', 'б', 'в'],
  deedAt: {},
  skillAt: {},
});
const growth: Growth = {
  heroes: {
    asya: { beginning: 'Росток', paths: [path('garden'), path('welcome')] },
    finn: { beginning: 'Кружка', paths: [path('bridge'), path('teach')] },
    tess: { beginning: 'Лента', paths: [path('trail'), path('guide')] },
  },
  pacts: Object.fromEntries(
    ['asya+finn', 'asya+tess', 'finn+tess'].map((key) => [
      key,
      {
        title: 'Первый ход',
        ask: 'О чём?',
        trial: 'Проверка',
        effect: 'Даёт',
        mended: { title: 'Другой ход', trial: 'Исправить', effect: 'Даёт другое' },
        at: {},
      },
    ]),
  ),
};
const NONE: GrowthRows = { heroes: {}, pacts: {} };
const PAIR = pairKey('finn', 'asya');
const NOW = 1_800_000_000_000;

/** Every step in turn, a second apart; a refused one fails the test. */
const played = (steps: readonly Step[], from: GrowthRows = NONE, at = NOW): GrowthRows =>
  steps.reduce<GrowthRows>((rows, step, i) => {
    const next = take(growth, rows, step, at + i * 1000);
    if (typeof next === 'string') throw new Error(`${step.kind}: ${next}`);
    return next;
  }, from);

const deed = (key: string, text = `Поступок ${key}`): Step => ({
  kind: 'deed',
  hero: 'asya',
  path: key,
  text,
});

describe('a hero’s path', () => {
  it('goes deed, path, technique, experience handed on — and no step before its turn', () => {
    const stages = [
      deed('garden'),
      { kind: 'choose', hero: 'asya', path: 'garden' },
      { kind: 'use', hero: 'asya', text: 'Нашла воду' },
      { kind: 'gift', hero: 'asya', text: 'Семена у Пома' },
    ] as const satisfies readonly Step[];
    let rows = NONE;
    expect(heroStage(rows.heroes['asya'])).toBe('deed');
    for (const [i, stage] of (['choose', 'skill', 'gift', 'done'] as const).entries()) {
      // Everything later than the next step is refused.
      for (const step of stages.slice(i + 1)) expect(take(growth, rows, step, NOW)).toBe('closed');
      rows = played([stages[i] as Step], rows, NOW + i * 1000);
      expect(heroStage(rows.heroes['asya'])).toBe(stage);
    }
    expect(rows.heroes['asya']).toMatchObject({
      chosen: 'garden',
      used: { text: 'Нашла воду' },
      gift: { text: 'Семена у Пома' },
    });
    expect(take(growth, rows, stages[3], NOW)).toBe('closed');
  });

  it('changes by the other path’s own deed until the technique is used', () => {
    const rows = played([deed('garden'), { kind: 'choose', hero: 'asya', path: 'garden' }]);
    expect(canChoose(rows.heroes['asya'], 'welcome')).toBe(false);
    // The same words are the same deed, whatever the letters' case or the spaces.
    expect(take(growth, rows, deed('welcome', '  поступок   GARDEN '), NOW)).toBe('same');
    const both = played([deed('welcome')], rows, NOW + 5000);
    expect(both.heroes['asya']?.chosen).toBe('garden');
    const changed = played([{ kind: 'choose', hero: 'asya', path: 'welcome' }], both, NOW + 6000);
    expect(changed.heroes['asya']?.chosen).toBe('welcome');
    const used = played([{ kind: 'use', hero: 'asya', text: 'Помогло' }], changed, NOW + 7000);
    expect(canChoose(used.heroes['asya'], 'garden')).toBe(false);
    expect(canWrite(growth, used, { kind: 'deed', hero: 'asya', path: 'garden' })).toBe(false);
  });

  it('refuses an empty text, an unknown hero or path, and keeps a memo short', () => {
    expect(take(growth, NONE, deed('garden', ' \n '), NOW)).toBe('empty');
    expect(take(growth, NONE, deed('bridge'), NOW)).toBe('closed');
    expect(take(growth, NONE, { kind: 'use', hero: 'nobody', text: 'Ход' }, NOW)).toBe('closed');
    const rows = played([deed('garden', 'я'.repeat(400))]);
    expect(rows.heroes['asya']?.deeds?.['garden']?.text).toHaveLength(MEMO_MAX);
  });

  it('is taken back one step at a time, the last written first', () => {
    let rows = played([
      deed('garden'),
      deed('welcome'),
      { kind: 'choose', hero: 'asya', path: 'welcome' },
      { kind: 'use', hero: 'asya', text: 'Ход' },
      { kind: 'gift', hero: 'asya', text: 'Ключ' },
    ]);
    const stages: string[] = [];
    for (let i = 0; i < 5; i += 1) {
      rows = played([{ kind: 'back', hero: 'asya' }], rows, NOW + 60_000 + i);
      stages.push(heroStage(rows.heroes['asya']));
    }
    expect(stages).toEqual(['gift', 'skill', 'choose', 'choose', 'deed']);
    expect(take(growth, rows, { kind: 'back', hero: 'asya' }, NOW)).toBe('closed');
  });
});

describe('two heroes’ word', () => {
  const pact = (text: string): Step => ({ kind: 'pact', pair: PAIR, text });

  it('is one for the pair, kept, and gives one joint move', () => {
    const rows = played([
      pact('Ждём друг друга'),
      { kind: 'keep', pair: PAIR, text: 'Подождали у моста' },
    ]);
    expect(pactStage(rows.pacts[PAIR])).toBe('move');
    expect(moveOf(growth.pacts[PAIR] as never, rows.pacts[PAIR]).title).toBe('Первый ход');
    const used = played([{ kind: 'duet', pair: PAIR, text: 'Провели всех' }], rows, NOW + 9000);
    expect(pactStage(used.pacts[PAIR])).toBe('done');
    expect(take(growth, used, { kind: 'duet', pair: PAIR, text: 'Ещё раз' }, NOW)).toBe('closed');
  });

  it('broken and mended together, gives another move', () => {
    const rows = played([pact('Ждём'), { kind: 'strain', pair: PAIR, text: 'Ушёл один' }]);
    expect(pactStage(rows.pacts[PAIR])).toBe('mend');
    // Keeping it needs words of its own.
    expect(take(growth, rows, { kind: 'keep', pair: PAIR, text: 'ушёл один' }, NOW)).toBe('same');
    const mended = played([{ kind: 'keep', pair: PAIR, text: 'Вернулся' }], rows, NOW + 9000);
    expect(moveOf(growth.pacts[PAIR] as never, mended.pacts[PAIR]).title).toBe('Другой ход');
  });
});

describe('records from elsewhere', () => {
  const full = played([
    deed('garden'),
    { kind: 'choose', hero: 'asya', path: 'garden' },
    { kind: 'use', hero: 'asya', text: 'Ход' },
    { kind: 'pact', pair: PAIR, text: 'Ждём' },
  ]);

  it('are read anew: unknown names, missing steps and broken shapes fall away', () => {
    const later = NOW + 60_000;
    expect(readRows(growth, JSON.parse(JSON.stringify(full)), later)).toEqual(full);
    expect(readRows(growth, null)).toEqual(NONE);
    expect(readRows(growth, { heroes: [], pacts: 'x' })).toEqual(NONE);
    const odd = readRows(
      growth,
      {
        heroes: {
          asya: { at: 5, chosen: 'garden', used: { text: 'Без поступка' } },
          finn: {
            at: 6,
            deeds: { bridge: { text: ' Связал ', page: '<b>' }, far: { text: 'Нет' } },
          },
          tess: { at: 1.5, deeds: { trail: { text: 'Дробное время' } } },
          nobody: { at: 5 },
        },
        pacts: { [PAIR]: { at: 5, kept: { text: 'Без слова' } }, 'finn+asya': { at: 5 } },
      },
      later,
    );
    expect(odd).toEqual({
      heroes: { asya: { at: 5 }, finn: { at: 6, deeds: { bridge: { text: 'Связал' } } } },
      pacts: { [PAIR]: { at: 5 } },
    });
  });

  it('from a clock far ahead are not taken: they would outrank every change after them', () => {
    const ahead = { heroes: { asya: { at: NOW + 3 * 86_400_000, chosen: 'garden' } } };
    expect(readRows(growth, ahead, NOW).heroes).toEqual({});
  });

  it('of this device outlive its clock being put right: they are dated now, once', () => {
    const taught: Step = { kind: 'deed', hero: 'finn', path: 'teach', text: 'Научил' };
    const ahead = played([taught], full, NOW + 3 * 86_400_000);
    const now = NOW + 60_000;
    const own = readOwn(growth, JSON.parse(JSON.stringify(ahead)), now);
    expect(own.mended).toBe(true);
    expect(own.rows).toEqual({
      ...full,
      heroes: { ...full.heroes, finn: { ...ahead.heroes['finn'], at: now } },
    });
    expect(readOwn(growth, own.rows, now)).toEqual({ rows: own.rows, mended: false });
    expect(readOwn(growth, null, NOW)).toEqual({ rows: NONE, mended: false });
  });

  it('merge by the newest change of each hero and pair, and say whose words are new', () => {
    const mine = played([deed('garden', 'Старое')]);
    const theirs = played([deed('garden', 'Новое')], NONE, NOW + 1000);
    const one = merge(mine, theirs, 'orchard-scene-1');
    expect(one.heroes).toEqual(['asya']);
    expect(one.rows.heroes['asya']?.deeds?.['garden']).toEqual({
      text: 'Новое',
      page: 'orchard-scene-1',
    });
    // The older record changes nothing, the same one again neither.
    expect(merge(one.rows, mine)).toMatchObject({ heroes: [], pacts: [], rows: one.rows });
    expect(merge(one.rows, theirs).heroes).toEqual([]);
    // What was taken back on one device is gone on the other too.
    const back = played([{ kind: 'back', hero: 'asya' }], one.rows, NOW + 5000);
    expect(heroStage(merge(one.rows, back).rows.heroes['asya'])).toBe('deed');
  });

  it('keep the DM’s scene beside words a card sends back without it', () => {
    const book = take(growth, NONE, deed('garden'), NOW, 'orchard-scene-1') as GrowthRows;
    const card = part(book, 'asya');
    expect(JSON.stringify(card)).not.toContain('orchard');
    const chosen = played([{ kind: 'choose', hero: 'asya', path: 'garden' }], card, NOW + 1000);
    const { rows } = merge(book, chosen, 'market-scene-1');
    expect(rows.heroes['asya']).toMatchObject({
      chosen: 'garden',
      deeds: { garden: { page: 'orchard-scene-1' } },
    });
  });

  it('a card carries its own hero and the pairs the hero stands in, no one else’s', () => {
    const rows = played(
      [
        { kind: 'deed', hero: 'finn', path: 'teach', text: 'Научил' },
        { kind: 'pact', pair: 'finn+tess', text: 'Не наше дело' },
      ],
      full,
      NOW + 10_000,
    );
    expect(part(rows, 'asya')).toEqual(full);
    expect(newer(rows, full)).toEqual({
      heroes: { finn: rows.heroes['finn'] },
      pacts: { 'finn+tess': rows.pacts['finn+tess'] },
    });
    expect(newer(full, rows)).toEqual(NONE);
  });

  it('a device whose clock is behind still makes its own change the newest', () => {
    const ahead = played([deed('garden')], NONE, NOW + 3_600_000);
    const chosen = played([{ kind: 'choose', hero: 'asya', path: 'garden' }], ahead, NOW);
    expect(newer(chosen, ahead).heroes['asya']?.chosen).toBe('garden');
  });
});

describe('what a step back and another device leave behind', () => {
  const after = (rows: GrowthRows, ...steps: Step[]): GrowthRows =>
    steps.reduce((now, one, i) => {
      const next = take(growth, now, one, 1_000 + i);
      if (typeof next === 'string') throw new Error(next);
      return next;
    }, rows);
  const empty: GrowthRows = { heroes: {}, pacts: {} };
  const deed: Step = { kind: 'deed', hero: 'asya', path: 'garden', text: 'Оставила яблоко' };
  const full = after(
    empty,
    deed,
    { kind: 'choose', hero: 'asya', path: 'garden' },
    { kind: 'use', hero: 'asya', text: 'Нашла воду' },
    { kind: 'pact', pair: 'asya+finn', text: 'Не рубить корни' },
  );

  it('counts the steps, so that a step taken back is told from a new one', () => {
    expect(stepsIn(undefined)).toBe(0);
    expect(stepsIn(full.heroes['asya'])).toBe(3);
    const back = after(full, { kind: 'back', hero: 'asya' });
    expect(stepsIn(back.heroes['asya'])).toBe(2);
  });

  it('keeps the words that went for the slip they were written on', () => {
    expect(lostWords(full, after(full, { kind: 'back', hero: 'asya' }))).toEqual([
      { what: { kind: 'use', hero: 'asya' }, text: 'Нашла воду' },
    ]);
    expect(lostWords(full, after(full, { kind: 'back', pair: 'asya+finn' }))).toEqual([
      { what: { kind: 'pact', pair: 'asya+finn' }, text: 'Не рубить корни' },
    ]);
    expect(lostWords(empty, full)).toEqual([]);
  });

  it('keeps a deed outranked by the book’s newer record', () => {
    const phone = after(empty, deed);
    const other: Step = { kind: 'deed', hero: 'asya', path: 'welcome', text: 'Позвала к огню' };
    const book = take(growth, empty, other, 9_000) as GrowthRows;
    const { rows } = merge(phone, book);
    expect(lostWords(phone, rows)).toEqual([
      { what: { kind: 'deed', hero: 'asya', path: 'garden' }, text: 'Оставила яблоко' },
    ]);
  });

  it('gives the open scene to this moment’s records only', () => {
    const phone = after(empty, deed);
    const placeOf = (since: number) =>
      merge(empty, phone, 'orchard-scene-2', since).rows.heroes['asya']?.deeds?.['garden']?.page;
    expect(placeOf(0)).toBe('orchard-scene-2');
    expect(placeOf(5_000)).toBeUndefined();
  });
});
