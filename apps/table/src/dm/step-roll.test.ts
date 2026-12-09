import { expect, it, vi } from 'vitest';

import type { Check, Step } from '../data.ts';

vi.mock('./hand-ui.ts', () => ({ canHand: () => true }));
const { stepRolls } = await import('./step-roll.ts');

const check: Check = {
  line: 'Понять, кто смотрит в окно.',
  options: [
    { check: { kind: 'skill', skill: 'survival' }, dc: 12 },
    { check: { kind: 'skill', skill: 'persuasion' }, dc: 12 },
    { check: { kind: 'skill', skill: 'intimidation' }, dc: 13 },
  ],
};
const step = (kind: Step['kind'], text: string): Step => ({ kind, text });
const count = (html: string, what: string) => html.split(what).length - 1;

it('gives a «Бросок» step the ways its own words name', () => {
  const steps = [
    step('do', 'Харизма (Убеждение) — не бросок.'),
    step('roll', 'Мудрость (Выживание) Сл 12 — глина на сапогах красная.'),
    step('roll', 'Харизма (Убеждение) Сл 12 или Харизма (Запугивание) Сл 13 — секреты.'),
    step('roll', 'Мудрость (Внимательность) Сл 10 — нитка.'),
  ];
  const tools = stepRolls('Кто смотрит в окно', check, steps);
  const [aside, boots, secrets, thread] = steps.map((s) => {
    const html = tools?.(s);
    return html ? html.text : '';
  });
  expect(aside).toBe('');
  expect(count(boots ?? '', 'class="check-way"')).toBe(1);
  expect(boots).toContain('data-skill="survival"');
  expect(boots).toContain('Попросить бросок на телефоне');
  expect(boots).toContain('Бросить себе к20');
  expect(count(secrets ?? '', 'class="check-way"')).toBe(2);
  expect(secrets).not.toContain('data-skill="survival"');
  // A roll the scene's check does not have gets no buttons.
  expect(thread).toBe('');
});

it('gives every way to the first «Бросок» step when no step names one', () => {
  const steps = [step('roll', 'Попросите бросок.'), step('roll', 'И ещё один.')];
  const tools = stepRolls('Сцена', check, steps);
  const first = tools?.(steps[0] as Step);
  expect(count(first ? first.text : '', 'class="check-way"')).toBe(3);
  expect(tools?.(steps[1] as Step)).toBe('');
});

it('answers nothing for a scene without a check', () => {
  expect(stepRolls('Сцена', undefined, [step('roll', 'Бросок.')])).toBeUndefined();
});
