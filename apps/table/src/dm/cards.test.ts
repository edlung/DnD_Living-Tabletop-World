import { describe, expect, it } from 'vitest';

import type { Page } from '../data.ts';
import { esc } from '../html.ts';
import { dmText } from './cards.ts';

/**
 * The DM's text as it was marked before offline Stage 1620, with lookbehind — kept here, where no
 * browser loads it, to hold the rewrite to the same marks.
 */
function before(text: string, people: Page['people'] = []): string {
  const breakAt = /(?<=[.!?…»])\s+(?=[«А-ЯЁA-Z0-9—])/u;
  const lines = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  for (const line of lines) {
    if (line.length < 420) {
      chunks.push(line);
      continue;
    }
    let current = '';
    for (const sentence of line.split(breakAt)) {
      if (current && current.length + sentence.length > 380) {
        chunks.push(current);
        current = sentence;
      } else current = current ? `${current} ${sentence}` : sentence;
    }
    if (current) chunks.push(current);
  }
  const words = people
    .flatMap((p) => p.words.map((word) => ({ word, key: p.person })))
    .filter((w) => w.word.length > 2)
    .sort((a, b) => b.word.length - a.word.length);
  const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const nameRe = words.length
    ? new RegExp(
        `(?<![а-яёА-ЯЁ])(${words.map((w) => escape(esc(w.word))).join('|')})(?![а-яё])`,
        'gu',
      )
    : null;
  const keyOf = new Map(words.map((w) => [esc(w.word), w.key]));
  return chunks
    .map((paragraph) => {
      let out = esc(paragraph);
      out = out.replace(/«([^«»]{2,500})»/g, '<span class="line">«$1»</span>');
      out = out.replace(
        /(?<![а-яёА-ЯЁ\w])(Сл|СЛ|КД)\s?(\d{1,2})(?!\d)/gu,
        '<b class="dc">$1&nbsp;$2</b>',
      );
      out = out.replace(
        /(?<![\w.])(\d{0,2})([dк])(4|6|8|10|12|20|100)(?:\s?([+−-])\s?(\d{1,2}))?(?![\wа-я])/gu,
        (all: string, count: string, _d: string, sides: string, sign?: string, plus?: string) => {
          const formula = `${count || '1'}к${sides}${sign && plus ? `${sign === '+' ? '+' : '-'}${plus}` : ''}`;
          return `<button type="button" class="ref roll" data-act="roll" data-formula="${formula}" data-label="${formula}" title="Бросить себе">${all}</button>`;
        },
      );
      if (nameRe)
        out = out.replace(nameRe, (name: string) => {
          const key = keyOf.get(name);
          return key
            ? `<button type="button" class="ref person" data-act="person" data-key="${esc(key)}">${name}</button>`
            : name;
        });
      return `<p>${out}</p>`;
    })
    .join('');
}

const people: Page['people'] = [
  { person: 'finn', words: ['Финн', 'Финна', 'Финну'] },
  { person: 'keeper', words: ['Смотритель', 'Смотрителя', 'Ор'] },
];

const SAMPLES = [
  'Проверка Сл 12, у смотрителя КД 13. КД15 и Сл12 тоже. ОтКД 13 — не сложность, а КД 130 — не КД.',
  'Урон 2к6+3, потом к20, 1d8 − 1 и d100. Не кубик: 123к6, v2к6, 1.к6, к7, к20м, 3к6а.',
  'к6 в начале строки, в конце 2к8',
  '«Финн, беги!» — кричит Смотритель. Финна ждут у причала; Финну нечего бояться. Неуфинн и Финнов — не имена.',
  'Смотритель(КД 13) бьёт на 1к8+2 <b>сильно</b> & «тихо» говорит: «Сл 15 — много».',
  `${'Первое предложение идёт долго и никуда не спешит. '.repeat(6)}«Реплика героя!» ${'Второе тоже тянется, как туман над гаванью? '.repeat(6)}— Тире начинает. ${'А третье кончается… '.repeat(8)}9 фонарей горят.`,
  'Строка первая с КД 11.\n\nСтрока вторая: Финн бросает к20+5.\n   \nТретья.',
  '',
];

describe('the DM’s text marked without lookbehind (offline Stage 1620)', () => {
  it('marks difficulties, dice, speech and names exactly as before', () => {
    for (const sample of SAMPLES) {
      expect(dmText(sample, people).text).toBe(before(sample, people));
      expect(dmText(sample).text).toBe(before(sample));
    }
  });

  it('marks what the DM expects', () => {
    const out = dmText('Финн бросает 2к6+3 против КД 13.', people).text;
    expect(out).toContain('data-key="finn">Финн</button>');
    expect(out).toContain('data-formula="2к6+3"');
    expect(out).toContain('>2к6+3</button>');
    expect(out).toContain('<b class="dc">КД&nbsp;13</b>');
  });
});
