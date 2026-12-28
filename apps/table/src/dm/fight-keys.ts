import { damage, heal, setTemp } from './fight-state.ts';
import { setInitiative } from './fight-mend.ts';
import { ui, type Attempt } from './fight-ui.ts';
import type { FightState } from '../link.ts';
import { relayAvailable } from '../remote/relay.ts';
import { hits } from '../words.ts';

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
  ui.notice = null;
  ui.hold = result.concentration !== null && t ? { id: t.id, dc: result.concentration } : null;
  return result.state;
}

/** A blow that struck takes its hit points; the page goes back to whoever dealt it. */
export function strike(state: FightState, blow: Attempt, amount: number): FightState {
  const target = fighter(state, blow.target);
  const next = hurt(state, blow.target, amount, blow.attacker);
  // Another number, or one more step back, begins from here.
  ui.struck = { state: next, attempt: { ...blow, damage: amount } };
  ui.mode = { kind: 'idle' };
  ui.picked = blow.attacker;
  ui.notice =
    target?.kind === 'hero' && !target.byDm
      ? `${target.name} получает ${String(amount)} урона: ${relayAvailable() ? 'число ушло на телефон, игрок примет его там' : 'игрок отмечает сам'}.`
      : `${target?.name ?? ''}. Снято: ${hits(amount)}.`;
  return next;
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
        typed: true,
      };
      return state;
    case 'hit': {
      if (mode.attempt) return strike(state, mode.attempt, n);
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
