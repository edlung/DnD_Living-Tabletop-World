import { expect, it } from 'vitest';
import type { Sheet } from '../data.ts';
import { CONDITIONS, CONDITION_IDS } from '../fight/conditions.ts';
import { cardRoll } from './card-roll.ts';
const sheet = { classes: [] } as unknown as Sheet;
it('blocks attacks during incapacity regardless of whose turn it is', () => {
  for (const id of CONDITION_IDS) {
    const result = cardRoll(
      { label: 'Проверка: атака', d20: '1', combat: '' },
      sheet,
      { slots: [], hp: 1, fromDm: { conditions: [{ id, rounds: 1 }], concentrating: false } },
      null,
    );
    expect(typeof result, id).toBe(CONDITIONS[id].incapacitated ? 'string' : 'object');
  }
});
it('applies the same automatic failures at zero and keeps other saves available', () => {
  for (const save of ['str', 'dex', 'wis', 'con']) {
    const data = { label: 'Спасбросок', d20: '1', save };
    expect(typeof cardRoll(data, sheet, { slots: [], hp: 0 }, null)).toBe(
      ['str', 'dex'].includes(save) ? 'string' : 'object',
    );
    expect(typeof cardRoll(data, sheet, { slots: [], hp: 1 }, null)).toBe('object');
  }
});
