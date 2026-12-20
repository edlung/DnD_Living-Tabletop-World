import { describe, expect, it } from 'vitest';

import {
  d20Penalty,
  effectLine,
  failedSave,
  rollMode,
  setExhaustion,
  speedOf,
  toggleCondition,
} from './ailments.ts';
import type { Kept } from './hero-state.ts';
import { dropFound, gainCoins, spendCoins, spendRefusal, worthGp, writeFound } from './purse.ts';

const kept: Kept = { hp: 20, slots: [], max: 20 };

describe('the purse (offline Stage 1360)', () => {
  it('gains and spends coins, never below what it holds', () => {
    const rich = gainCoins(gainCoins(kept, 'gp', 12), 'sp', 5);
    expect(rich.coins).toEqual({ gp: 12, sp: 5 });
    expect(spendCoins(rich, 'gp', 4).coins?.gp).toBe(8);
    expect(spendRefusal(rich, 'gp', 13)).toBe('В кошельке только 12');
    expect(spendCoins(rich, 'gp', 13)).toBe(rich);
    expect(worthGp(rich)).toBe(12.5);
  });

  it('writes, changes and takes off a found thing', () => {
    const one = writeFound(kept, '  Ключ   от маяка ', ' латунный ');
    const [key] = one.found ?? [];
    expect(key).toMatchObject({ name: 'Ключ от маяка', note: 'латунный' });
    const changed = writeFound(one, 'Ключ от маяка', '', key?.id);
    expect(changed.found).toEqual([{ id: key?.id, name: 'Ключ от маяка' }]);
    expect(writeFound(kept, '   ', 'x')).toBe(kept);
    expect(dropFound(changed, key?.id ?? '').found).toEqual([]);
  });
});

describe('conditions on the card (SRD 5.2.1)', () => {
  it('Exhaustion takes 2 a level from d20 rolls and 5 feet a level from the speed', () => {
    const tired = setExhaustion(kept, 2);
    expect(d20Penalty(tired)).toBe(-4);
    expect(speedOf(tired, 30)).toBe(20);
    expect(setExhaustion(kept, 9).exhaustion).toBe(6);
    expect(effectLine(setExhaustion(kept, 6))).toMatch(/погибает/);
  });

  it('gives attacks and checks disadvantage, and cancels against advantage', () => {
    const poisoned = toggleCondition(kept, 'poisoned');
    expect(rollMode(poisoned, 'attack', null)).toEqual({ mode: 'disadvantage', why: ['Отравлен'] });
    expect(rollMode(poisoned, 'check', null).mode).toBe('disadvantage');
    expect(rollMode(poisoned, 'other', null).mode).toBeNull();
    expect(rollMode(poisoned, 'attack', 'advantage').mode).toBeNull();
    const unseen = toggleCondition(kept, 'invisible');
    expect(rollMode(unseen, 'attack', null).mode).toBe('advantage');
    expect(rollMode(toggleCondition(unseen, 'prone'), 'attack', null).mode).toBeNull();
    expect(toggleCondition(poisoned, 'poisoned').conditions).toEqual([]);
  });

  it.each(['paralyzed', 'petrified', 'stunned', 'unconscious'] as const)(
    '%s on the card or from the DM resolves only Strength and Dexterity saves',
    (id) => {
      const byDm = { ...kept, fromDm: { conditions: [{ id, rounds: 1 }], concentrating: false } };
      for (const state of [toggleCondition(kept, id), byDm]) {
        expect(failedSave(state, 'str')).toBe(id);
        expect(failedSave(state, 'dex')).toBe(id);
        for (const other of ['con', 'int', 'wis', 'cha', undefined]) {
          expect(failedSave(state, other)).toBeUndefined();
        }
      }
    },
  );

  it('stops the hero under Restrained and says what the card counts', () => {
    const held = toggleCondition(kept, 'restrained');
    expect(speedOf(held, 30)).toBe(0);
    expect(effectLine(held)).toContain('атаки с помехой');
    expect(effectLine(kept)).toBe('');
  });
});
