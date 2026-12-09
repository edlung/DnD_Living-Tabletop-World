import { describe, expect, it, vi } from 'vitest';

import { raw } from '../html.ts';

import type { Campaign, Step } from '../data.ts';
import { scenePlayed, script } from './script.ts';

/** The scene as a script (ADR 0110): what the DM reads, in order, and the book's data behind it. */
const campaign = {
  id: 'test',
  people: [
    {
      key: 'runa',
      name: 'Капитан Руна',
      voice: 'Короткие фразы.',
      want: 'Вернуть экипаж.',
      knows: ['Адрес Северина.'],
    },
  ],
  clues: [{ key: 'log', name: 'Журнал', appearance: 'Открытый журнал.', statement: 'Задержки.' }],
  handouts: [{ key: 'ticket', title: 'Билет', text: '' }],
} as unknown as Campaign;

const steps: Step[] = [
  {
    kind: 'enter',
    person: 'runa',
    when: 'Сразу.',
    look: 'Серебряные волосы.',
    line: '«Садитесь».',
    topics: [{ ask: 'Где?', say: '«В саду»' }],
    keep: 'О подписи молчит.',
  },
  { kind: 'enter', name: 'Пекарь', line: '«Пирог!»', optional: true, when: 'Если позовут.' },
  { kind: 'clue', clue: 'log', when: 'Если осмотрят.' },
  { kind: 'clue', handout: 'ticket', text: 'Покажите билет.' },
  { kind: 'roll', text: 'Внимательность Сл 10.' },
  { kind: 'end', when: 'Когда увидели.', bridge: 'Скрипят ворота.' },
];

describe('a scene as a script', () => {
  const html = String(script(campaign, 'p1', steps, 'Гармошка играет.', 'Пристань'));

  it('opens with the read-aloud and numbers every step after it', () => {
    expect(html.match(/<li class="step /g)).toHaveLength(steps.length + 1);
    expect(html.indexOf('Гармошка играет.')).toBeLessThan(html.indexOf('Садитесь'));
  });

  it('brings a person in with their look read aloud, their voice from the card and their line', () => {
    expect(html).toContain('data-act="person" data-key="runa"');
    expect(html).toContain('Как выглядит — вслух');
    expect(html).toContain('Короткие фразы.');
    expect(html).toContain('<p class="say">«Садитесь».</p>');
    expect(html).toContain('Если спросят');
    expect(html).toContain('Не скажет');
  });

  it('names a person without a card in plain bold, not as a link', () => {
    expect(html).toContain('<b>Пекарь</b>');
  });

  it('reads a find aloud from the clue, marks it, and casts a handout', () => {
    expect(html).toContain('Открытый журнал.');
    expect(html).toContain('data-act="clue" data-key="log"');
    expect(html).toContain('&quot;handout&quot;:&quot;ticket&quot;');
  });

  it('ends the scene with the bridge read aloud and a button to the next page', () => {
    expect(html).toContain('Переход — вслух');
    expect(html).toContain('data-act="step-next"');
    expect(html).toContain('Дальше: Пристань');
  });

  it('marks a step played only by the table’s press: none is played or current at first', () => {
    expect(html.match(/class="step-n"/g)).toHaveLength(steps.length + 1);
    expect(html).toContain('data-act="step-done" data-page="p1" data-n="0"');
    expect(html).not.toContain('is-done');
    expect(html).not.toContain('is-now');
  });

  it('sets a step the table may skip apart', () => {
    expect(html).toContain('step is-enter is-optional');
    expect(html).toContain('по ситуации');
  });

  it('gives the card’s wants and knowledge for a question the script did not foresee', () => {
    expect(html).toContain('Спросили о другом');
    expect(html).toContain('Вернуть экипаж.');
    expect(html).toContain('Адрес Северина.');
  });
});

describe('a scene played through (playtest 2026-12-09)', () => {
  const book = { ...campaign, id: 'played' } as Campaign;
  const scene: Step[] = [
    { kind: 'do', text: 'Откройте дверь.' },
    { kind: 'roll', text: 'Бросок.', optional: true },
    { kind: 'end', text: 'Сцена закончена.' },
  ];
  const tick = (page: string, marks: number[]) => {
    localStorage.setItem('ltw-table:steps-played:played', JSON.stringify({ [page]: marks }));
  };

  it('is one whose last step is ticked, or every step but the «по ситуации» ones', () => {
    const map = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => {
        map.set(key, value);
      },
    });
    expect(scenePlayed(book, 'a', scene, 'Вслух.')).toBe(false);
    tick('a', [0, 1]);
    expect(scenePlayed(book, 'a', scene, 'Вслух.')).toBe(false);
    tick('a', [3]);
    expect(scenePlayed(book, 'a', scene, 'Вслух.')).toBe(true);
    tick('b', [0]);
    expect(scenePlayed(book, 'b', scene.slice(0, 2), undefined)).toBe(true);
    expect(scenePlayed(book, 'c', [], 'Вслух.')).toBe(false);
    vi.unstubAllGlobals();
  });

  it('asks each step for the buttons of its check, and draws what a step answers', () => {
    const twice: Step[] = [...scene.slice(0, 2), { kind: 'roll', text: 'Ещё.' }];
    const tools = (step: Step) =>
      step.text === 'Ещё.' ? raw('<div class="step-roll">кнопки</div>') : '';
    const html = script(book, 'd', twice, undefined, undefined, undefined, tools).text;
    expect(html.split('step-roll').length - 1).toBe(1);
    expect(html.indexOf('step-roll')).toBeGreaterThan(html.indexOf('Ещё.'));
    expect(script(book, 'd', twice, 'Вслух.', undefined).text).not.toContain('step-roll');
  });
});
