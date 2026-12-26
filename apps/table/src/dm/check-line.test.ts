import { describe, expect, it } from 'vitest';

import type { Check, Page, Step } from '../data.ts';
import { checkWords, sendsToCard, waysNamed } from './check-line.ts';

const skill = (name: string, dc = 12) => ({ check: { kind: 'skill', skill: name }, dc });
const page = (check: Check, ...steps: Step[]): Page => ({
  key: 'scene',
  title: 'Сцена',
  readAloud: '',
  text: '',
  place: 'yard',
  check,
  steps,
});
const roll = (text: string, more: Partial<Step> = {}): Step => ({ kind: 'roll', text, ...more });

describe('what a «Проверка» step leaves to its card', () => {
  const step = roll(
    'Уговорить Леву — Харизма (Убеждение) Сл 13. Успех: он обещает прийти. Провал — на карточке проверки.',
  );
  const line =
    'Харизма (Убеждение), Сл 13, — уговорить Леву; с помехой, если его обвинили при всех. Успех — он обещает прийти. Неудача — он забирает тубус: «Минута вышла. Дальше — без меня»; завтра к нему идут с Сл 15. Даня бросает с преимуществом.';

  it('is the failure first, then the conditions the step does not name', () => {
    const card = checkWords(page({ line, options: [skill('persuasion', 13)] }, step), step);
    expect(card.open).toEqual([
      {
        tone: 'lost',
        text: 'Неудача — он забирает тубус: «Минута вышла. Дальше — без меня»; завтра к нему идут с Сл 15.',
      },
      {
        tone: 'rule',
        text: 'Харизма (Убеждение), Сл 13, — уговорить Леву; с помехой, если его обвинили при всех.',
      },
      { tone: 'rule', text: 'Даня бросает с преимуществом.' },
    ]);
    expect(card.more).toEqual([]);
  });

  it('is cut inside a sentence where an outcome begins', () => {
    const one = roll('Интеллект (Анализ) Сл 12. Провал — на карточке проверки.');
    const text = 'Интеллект (Анализ) Сл 12: успех — буквы сошлись; провал — виден один развод.';
    const card = checkWords(page({ line: text, options: [skill('investigation')] }, one), one);
    expect(card.open).toEqual([
      { tone: 'lost', text: 'Провал — виден один развод.' },
      { tone: 'won', text: 'Успех — буквы сошлись.' },
    ]);
  });

  it('keeps another step’s part of the line aside, its failure too', () => {
    const heal = roll(
      'Мудрость (Медицина) Сл 10 — кровь остановлена. Провал — на карточке проверки.',
    );
    const seal = roll('Интеллект (История) Сл 12 — печать узнали. Провал — на карточке проверки.');
    const check = {
      line: 'Мудрость (Медицина) Сл 10 — кровь остановлена; провал — она слабеет. Интеллект (История) Сл 12 — печать узнали.',
      options: [skill('medicine', 10), skill('history')],
    };
    const scene = page(check, heal, seal);
    expect(checkWords(scene, heal).open).toEqual([{ tone: 'lost', text: 'Провал — она слабеет.' }]);
    const second = checkWords(scene, seal);
    expect(second.open).toEqual([]);
    expect(second.more.map((x) => x.text).join(' ')).toContain('Провал — она слабеет.');
  });

  it('knows whose the words are when two steps try one skill', () => {
    const wood = roll('Хворост — Мудрость (Выживание) Сл 13. Провал — на карточке проверки.');
    const track = roll('След — Мудрость (Выживание) Сл 12. Провал — на карточке проверки.');
    const check = {
      line: 'Хворост: Мудрость (Выживание) Сл 13 — тепло +3. Провал — тепло +2. След: Мудрость (Выживание) Сл 12 — зверь шёл вскачь; провал — следы занесло.',
      options: [skill('survival', 13), skill('survival', 12)],
    };
    const lost = (step: Step) =>
      checkWords(page(check, wood, track), step)
        .open.filter((words) => words.tone === 'lost')
        .map((words) => words.text);
    expect(lost(wood)).toEqual(['Провал — тепло +2.']);
    expect(lost(track)).toEqual(['Провал — следы занесло.']);
  });

  it('folds long rules away, never the failure nor an advantage', () => {
    const rules = 'Кладовая стоит открытой, и сторож глядит в другую сторону. '.repeat(9);
    const text = `${rules}С преимуществом, если принесли огурцы. Провал: сторож свистит.`;
    const card = checkWords(page({ line: text, options: [skill('persuasion')] }, step), step);
    expect(card.open.map((x) => x.text)).toEqual([
      'Провал: сторож свистит.',
      'С преимуществом, если принесли огурцы.',
    ]);
    expect(card.more).toHaveLength(1);
  });

  it('is nothing when the step says all itself, but for a disadvantage no step names', () => {
    const own = roll('Мудрость (Проницательность) Сл 12: чего он не сказал.');
    const said = { kind: 'do', when: 'Если проверка не удалась.', text: 'Он уходит.' } as const;
    const plain = 'Мудрость (Проницательность) Сл 12. Успех: он говорит. Провал: он уходит.';
    const options = [skill('insight')];
    expect(checkWords(page({ line: plain, options }, own, said), own).open).toEqual([]);
    const hidden = `${plain} Завтра он бросает с помехой.`;
    expect(checkWords(page({ line: hidden, options }, own, said), own).open).toEqual([
      { tone: 'rule', text: 'Завтра он бросает с помехой.' },
    ]);
    const told = { ...said, text: 'Он уходит, и завтра бросают с помехой.' };
    expect(checkWords(page({ line: hidden, options }, own, told), own).open).toEqual([]);
  });

  it('leaves a story of the master’s own to its step', () => {
    const own = roll('Провал — на карточке проверки.', { ways: [skill('insight')], lost: 'Ушёл.' });
    expect(checkWords(page({ line, options: [] }, own), own)).toEqual({ open: [], more: [] });
  });

  it('knows which steps send for it', () => {
    expect(sendsToCard(step)).toBe(true);
    expect(sendsToCard(roll('Когда с помехой, сказано в проверке сцены.'))).toBe(true);
    expect(sendsToCard(roll('Промах — на карточке боя.'))).toBe(false);
    expect(sendsToCard({ kind: 'do', text: 'Напишите имя на карточке.' })).toBe(false);
  });
});

describe('the ways a step offers', () => {
  const check = {
    line: '',
    options: [skill('athletics', 13), skill('acrobatics', 13), skill('athletics', 15)],
  };
  const dcs = (text: string) =>
    waysNamed(check, roll(text)).map((way) => `${way.check.skill ?? ''} ${String(way.dc)}`);

  it('are those it names, each with the difficulty it says', () => {
    expect(dcs('Сила (Атлетика) Сл 13.')).toEqual(['athletics 13']);
    expect(dcs('Та же проверка: Сила (Атлетика) Сл 15.')).toEqual(['athletics 15']);
    expect(dcs('Сила (Атлетика) Сл 13; Сл 15, если опоздали.')).toEqual([
      'athletics 13',
      'athletics 15',
    ]);
  });

  it('are all of them when the step names none, or no difficulty of theirs', () => {
    expect(dcs('Кто держит, тот и бросает.')).toHaveLength(3);
    expect(dcs('Сила (Атлетика), сложность скажет сцена.')).toEqual([
      'athletics 13',
      'athletics 15',
    ]);
    expect(waysNamed(null, roll('Сила (Атлетика)'))).toEqual([]);
  });
});
