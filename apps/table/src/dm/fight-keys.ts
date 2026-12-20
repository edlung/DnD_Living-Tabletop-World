import { damage, heal, setTemp } from './fight-state.ts';
import { setInitiative } from './fight-mend.ts';
import { ui } from './fight-ui.ts';
import type { FightState } from '../link.ts';

/**
 * What a number means in the fight (ADR 0078 §2; apart from `fight.ts` since offline Stage 1460):
 * damage applied with its concentration check said on the slip, and a number typed on the keypad by
 * what it was for — damage, healing, temporary hit points, an attack's total, a hit's damage, an
 * initiative rolled with real dice.
 */
const fighter = (state: FightState, id: string | undefined) =>
  state.fighters.find((f) => f.id === id);

/** Damage applied with its concentration check said on the slip. */
export function hurt(state: FightState, target: string, amount: number, by?: string): FightState {
  const result = damage(state, target, amount, by);
  const t = fighter(result.state, target);
  ui.notice =
    result.concentration !== null && t
      ? `${t.name} держит концентрацию: спасбросок Телосложения, Сл ${String(result.concentration)}`
      : null;
  return result.state;
}

/** A number typed on the keypad, by what it was for. */
export function typed(
  state: FightState,
  mode: Extract<typeof ui.mode, { kind: 'keypad' }>,
  n: number,
): FightState {
  switch (mode.purpose) {
    case 'damage':
      ui.mode = { kind: 'idle' };
      ui.picked = mode.target;
      return hurt(state, mode.target, n);
    case 'heal':
      ui.mode = { kind: 'idle' };
      ui.picked = mode.target;
      ui.notice = null;
      return heal(state, mode.target, n);
    case 'temp':
      ui.mode = { kind: 'idle' };
      ui.picked = mode.target;
      return setTemp(state, mode.target, n);
    case 'init':
      ui.mode = { kind: 'idle' };
      ui.picked = mode.target;
      return setInitiative(state, mode.target, n);
    case 'attack':
      ui.mode = {
        kind: 'target',
        attacker: mode.target,
        attack: null,
        heard: { total: n, natural: null },
      };
      return state;
    case 'hit': {
      if (mode.attempt) {
        ui.mode = { kind: 'result', attempt: { ...mode.attempt, damage: n } };
        return state;
      }
      // A hero's damage without an attack on this sheet: its last target, or ask for one.
      const last = ui.lastTarget.get(mode.target);
      if (last && fighter(state, last)) {
        ui.mode = { kind: 'idle' };
        ui.picked = last;
        return hurt(state, last, n, mode.target);
      }
      ui.mode = { kind: 'target', attacker: mode.target, attack: null, damage: n };
      return state;
    }
  }
}
