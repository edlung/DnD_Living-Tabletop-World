import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Growth, GrowthPath, GrowthRows } from '../growth/types.ts';

const sendKept = vi.fn<(room: string, message: unknown) => Promise<boolean>>();
const sendTell = vi.fn<(room: string, message: unknown) => Promise<boolean>>();
vi.mock('./relay.ts', () => ({
  sendKept: (room: string, message: unknown) => sendKept(room, message),
  sendTell: (room: string, message: unknown) => sendTell(room, message),
}));
const { GROWTH_WORD, parcels, readHeardGrowth, sendGrowth, tellGrowth } =
  await import('./growth.ts');

const NOW = 1_800_000_000_000;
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
const HEROES = ['asya', 'finn', 'mika', 'tess'];
const growth: Growth = {
  heroes: Object.fromEntries(
    HEROES.map((hero) => [hero, { beginning: 'Росток', paths: [path('one'), path('two')] }]),
  ),
  pacts: Object.fromEntries(
    HEROES.flatMap((a, i) => HEROES.slice(i + 1).map((b) => `${a}+${b}`)).map((pair) => [
      pair,
      {
        title: 'Ход',
        ask: 'О чём?',
        trial: 'Проверка',
        effect: 'Даёт',
        mended: { title: 'Другой ход', trial: 'Исправить', effect: 'Даёт другое' },
        at: {},
      },
    ]),
  ),
};
/** A path with every record as long as it may be, in two-byte letters. */
const long = 'ж'.repeat(240);
const full: GrowthRows = {
  heroes: {
    asya: {
      at: NOW,
      deeds: { one: { text: long }, two: { text: `${long.slice(1)}!` } },
      chosen: 'one',
      used: { text: long },
      gift: { text: long },
    },
  },
  pacts: Object.fromEntries(
    ['asya+finn', 'asya+mika', 'asya+tess'].map((pair) => [
      pair,
      {
        at: NOW,
        pact: { text: long },
        strain: { text: `${long.slice(1)}!` },
        kept: { text: `${long.slice(1)}?` },
        used: { text: long },
      },
    ]),
  ),
};
const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;
const joined = (parts: readonly GrowthRows[]): GrowthRows => ({
  heroes: Object.assign({}, ...parts.map((one) => one.heroes)) as GrowthRows['heroes'],
  pacts: Object.assign({}, ...parts.map((one) => one.pacts)) as GrowthRows['pacts'],
});

beforeEach(() => {
  sendKept.mockReset().mockResolvedValue(true);
  sendTell.mockReset().mockResolvedValue(true);
});

describe('a path in parcels', () => {
  it('fits the limit, loses no record and goes in as few messages as it can', () => {
    const small = parcels(full, 3_500);
    expect(small.length).toBeGreaterThan(1);
    for (const one of small) expect(bytes(one)).toBeLessThanOrEqual(3_500);
    expect(joined(small)).toEqual(full);
    expect(parcels(full, 12_000)).toHaveLength(1);
    expect(parcels({ heroes: {}, pacts: {} }, 3_500)).toEqual([]);
  });
});

describe('the card tells the book', () => {
  it('sends the hero’s own records and pairs, in an envelope an older book can read and drop', async () => {
    const others: GrowthRows = {
      heroes: { ...full.heroes, finn: { at: NOW, deeds: { one: { text: 'чужое' } } } },
      pacts: { ...full.pacts, 'finn+tess': { at: NOW, pact: { text: 'чужое' } } },
    };
    expect(await sendGrowth('room', 'lighthouse', 'asya', 3, others)).toBe(true);
    expect(sendKept).toHaveBeenCalledOnce();
    const [room, message] = sendKept.mock.calls[0] ?? [];
    expect(room).toBe('room');
    expect(message).toMatchObject({
      v: 1,
      campaign: 'lighthouse',
      hero: 'asya',
      level: 3,
      at: NOW,
    });
    expect(bytes(message)).toBeLessThan(16 * 1024);
    expect(JSON.stringify(message)).not.toContain('чужое');
    const heard = readHeardGrowth(message, 'lighthouse', growth, HEROES, NOW);
    expect(heard).toEqual({ hero: 'asya', rows: full });
  });

  it('asks for the book’s copy with nothing of its own, and says when no book heard', async () => {
    expect(await sendGrowth('room', 'lighthouse', 'asya', 3, { heroes: {}, pacts: {} })).toBe(true);
    expect(sendKept).toHaveBeenCalledOnce();
    sendKept.mockResolvedValue(false);
    expect(await sendGrowth('room', 'lighthouse', 'asya', 3, full)).toBe(false);
  });
});

describe('the book hears a card', () => {
  const said = (change: Record<string, unknown> = {}) => ({
    v: 1,
    campaign: 'lighthouse',
    hero: 'asya',
    level: 3,
    at: NOW,
    state: { growth: full },
    ...change,
  });

  it('takes no message of another kind, campaign or hero', () => {
    expect(readHeardGrowth(null, 'lighthouse', growth, HEROES, NOW)).toBeNull();
    expect(readHeardGrowth(said({ state: { hp: 12 } }), 'lighthouse', growth, HEROES)).toBeNull();
    expect(
      readHeardGrowth(said({ campaign: 'moon-pearl' }), 'lighthouse', growth, HEROES),
    ).toBeNull();
    expect(readHeardGrowth(said({ hero: 'nobody' }), 'lighthouse', growth, HEROES)).toBeNull();
    expect(readHeardGrowth(said({ v: 2 }), 'lighthouse', growth, HEROES)).toBeNull();
  });

  it('lets a card speak for its own hero and pairs only, with the known paths', () => {
    const heard = readHeardGrowth(
      said({
        state: {
          growth: {
            heroes: {
              asya: {
                at: NOW,
                deeds: { one: { text: 'своё' }, none: { text: 'нет такого пути' } },
              },
              finn: { at: NOW, deeds: { one: { text: 'чужое' } } },
            },
            pacts: { 'finn+tess': { at: NOW, pact: { text: 'чужое' } } },
          },
        },
      }),
      'lighthouse',
      growth,
      HEROES,
      NOW,
    );
    expect(heard?.rows).toEqual({
      heroes: { asya: { at: NOW, deeds: { one: { text: 'своё' } } } },
      pacts: {},
    });
  });
});

describe('the book tells a card', () => {
  it('sends the hero’s part only, each word within the relay’s limit', async () => {
    await tellGrowth('room', 'lighthouse', 'asya', {
      heroes: { ...full.heroes, finn: { at: NOW } },
      pacts: full.pacts,
    });
    const words = sendTell.mock.calls.map(([, word]) => word as { body: GrowthRows });
    expect(words.length).toBeGreaterThan(1);
    for (const word of words) {
      expect(word).toMatchObject({ v: 1, campaign: 'lighthouse', kind: GROWTH_WORD, to: 'asya' });
      expect(bytes(word)).toBeLessThanOrEqual(4096);
    }
    expect(joined(words.map((word) => word.body))).toEqual(full);
  });
});
