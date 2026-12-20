import { describe, expect, it } from 'vitest';

import type { Campaign } from '../data.ts';
import type { Growth, GrowthPath, GrowthRows } from './types.ts';
import {
  askingFor,
  heroState,
  journalLine,
  lastWritten,
  pactState,
  quoted,
  shortName,
} from './words.ts';

const path = (key: string, title: string, skill: string): GrowthPath => ({
  key,
  title,
  deed: `Поступок для «${title}».`,
  skill,
  effect: `Что даёт «${skill}».`,
  gift: 'Кому передать?',
  echo: 'Навсегда.',
  threads: ['а', 'б', 'в'],
  deedAt: {},
  skillAt: {},
});
const growth: Growth = {
  heroes: {
    asya: {
      beginning: '',
      paths: [path('garden', 'Садовница', 'Корни'), path('home', 'Дом', 'Чай')],
    },
    finn: {
      beginning: '',
      paths: [path('bridge', 'Зодчий', 'Пролёт'), path('teach', 'Друг', 'Руки')],
    },
  },
  pacts: {
    'asya+finn': {
      title: 'Мост из корней',
      ask: 'О чём вы условитесь?',
      trial: 'Где слово трудно сдержать?',
      effect: 'Даёт',
      mended: { title: 'Мост с поручнем', trial: 'Что изменить?', effect: 'Даёт другое' },
      at: {},
    },
  },
};
const hero = (key: string, name: string) => ({ key, name }) as Campaign['heroes'][number];
const campaign = {
  id: 'words-test',
  heroes: [hero('asya', 'Ася Речная'), hero('finn', 'Финн Меднолист')],
} as unknown as Campaign;
const AT = 1_800_000_000_000;
const rows: GrowthRows = {
  heroes: {
    asya: {
      at: AT,
      deeds: { garden: { text: 'Оставила росток' } },
      chosen: 'garden',
      used: { text: 'Корни удержали берег' },
    },
  },
  pacts: {
    'asya+finn': {
      at: AT,
      pact: { text: 'Ждать друг друга' },
      strain: { text: 'Финн ушёл вперёд' },
    },
  },
};

describe('the words of a path', () => {
  it('say where the hero stands at every step', () => {
    const states = [
      undefined,
      { at: AT, deeds: { garden: { text: 'a' } } },
      { at: AT, deeds: { garden: { text: 'a' } }, chosen: 'garden' },
      rows.heroes['asya'],
      { ...rows.heroes['asya'], at: AT, gift: { text: 'b' } },
    ].map(heroState);
    expect(new Set(states).size).toBe(states.length);
    const word = rows.pacts['asya+finn'];
    const pacts = [
      undefined,
      { at: AT, pact: { text: 'a' } },
      word,
      { at: AT, pact: { text: 'a' }, kept: { text: 'b' } },
      { at: AT, pact: { text: 'a' }, kept: { text: 'b' }, used: { text: 'c' } },
    ].map(pactState);
    expect(new Set(pacts).size).toBe(pacts.length);
  });

  it('call a hero by the first name, and by the whole one when two begin alike', () => {
    expect(shortName(campaign, 'asya')).toBe('Ася');
    const twins = {
      id: 'words-twins',
      heroes: [hero('a', 'Марта Широкий Шаг'), hero('b', 'Марта Тихая')],
    } as unknown as Campaign;
    expect(shortName(twins, 'a')).toBe('Марта Широкий Шаг');
  });

  it('put a title in quotation marks, with other marks for its own', () => {
    expect(quoted('Корни помнят')).toBe('«Корни помнят»');
    expect(quoted('Колонка «вижу»')).toBe('«Колонка „вижу“»');
  });

  it('ask for what the step is: a mended word asks how it was put right', () => {
    const keep = askingFor(campaign, growth, rows, { kind: 'keep', pair: 'asya+finn' });
    expect(keep?.cue).toContain('Что изменить?');
    const fresh = askingFor(
      campaign,
      growth,
      { heroes: {}, pacts: { 'asya+finn': { at: AT, pact: { text: 'a' } } } },
      { kind: 'keep', pair: 'asya+finn' },
    );
    expect(fresh?.cue).toContain('Где слово трудно сдержать?');
    expect(askingFor(campaign, growth, rows, { kind: 'use', hero: 'asya' })?.spends).toBe(true);
    expect(
      askingFor(campaign, growth, rows, { kind: 'deed', hero: 'asya', path: 'none' }),
    ).toBeNull();
  });

  it('name the last record for a step back and write it into the evening’s journal', () => {
    expect(lastWritten(campaign, growth, rows, { hero: 'asya' })).toContain('Корни удержали берег');
    expect(lastWritten(campaign, growth, rows, { pair: 'asya+finn' })).toContain('Финн ушёл');
    expect(journalLine(campaign, growth, rows, { hero: 'asya' })).toContain('Ася');
    expect(journalLine(campaign, growth, rows, { pair: 'asya+finn' })).toContain('Ася и Финн');
  });

  it('shorten a long record for the journal between two words', () => {
    const text = 'Разобрали старую скамью на доски и положили их через канаву. '.repeat(4).trim();
    const long: GrowthRows = { heroes: {}, pacts: { 'asya+finn': { at: AT, pact: { text } } } };
    const line = journalLine(campaign, growth, long, { pair: 'asya+finn' }) ?? '';
    expect(line.length).toBeLessThanOrEqual(200);
    expect(line.endsWith('…')).toBe(true);
    const head = 'Ася и Финн договорились. ';
    expect(line.startsWith(head)).toBe(true);
    const words = line.slice(head.length, -1);
    expect(text.startsWith(words)).toBe(true);
    expect(text[words.length]).toMatch(/[\s,.]/);
  });
});
