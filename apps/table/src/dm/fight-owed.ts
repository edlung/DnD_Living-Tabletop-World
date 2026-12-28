import { h, type Html } from '../html.ts';
import type { FightState } from '../link.ts';
import { hurt } from './fight-keys.ts';
import { nextTurn } from './fight-state.ts';
import type { Mode, Ui } from './fight-ui.ts';

/**
 * A turn does not pass over damage that was rolled or heard and not applied (playtest 2026-12-09,
 * finding 2): «Следующий ход» then asks on the slip — apply it and pass the turn, or forget it.
 * Before, the number was dropped without a word and «Отменить» could not bring it back.
 */
export function owed(mode: Mode): number | null {
  if (mode.kind === 'result') {
    const a = mode.attempt;
    return a.outcome !== 'miss' && a.damage !== null && !a.applied ? a.damage : null;
  }
  return mode.kind === 'target' && mode.damage !== undefined ? mode.damage : null;
}

function pass(state: FightState, ui: Ui): FightState {
  ui.picked = null;
  ui.mode = { kind: 'idle' };
  return nextTurn(state);
}

/**
 * The presses that pass the turn. Returns the fight to keep, `ui` when only the slip changed (the
 * question is asked), null when the press is not one of these.
 */
export function turnPress(act: string, state: FightState, ui: Ui): FightState | 'ui' | null {
  const mode = ui.mode;
  if (act === 'fight-next') {
    // A number typed for a blow and not confirmed is as good as damage that waits.
    if (mode.kind === 'keypad' && mode.attempt && mode.value) {
      const attempt = { ...mode.attempt, damage: Number(mode.value) };
      ui.mode = { kind: 'result', attempt, asked: true };
      return 'ui';
    }
    if ((mode.kind === 'result' || mode.kind === 'target') && owed(mode) !== null) {
      ui.mode = { ...mode, asked: true };
      return 'ui';
    }
    ui.notice = null;
    return pass(state, ui);
  }
  if (act === 'fight-next-drop') {
    ui.notice = null;
    return pass(state, ui);
  }
  if (act === 'fight-next-apply') {
    if (mode.kind !== 'result' || owed(mode) === null) return null;
    const a = mode.attempt;
    // The concentration check `hurt` says stays on the slip of whoever acts next.
    return pass(hurt(state, a.target, a.damage ?? 0, a.attacker), ui);
  }
  return null;
}

/** The question on the slip, for an outcome whose damage waits and for damage that waits for a target. */
export function owedAsk(state: FightState, mode: Mode): Html {
  const amount = owed(mode);
  if (amount === null || (mode.kind !== 'result' && mode.kind !== 'target') || !mode.asked)
    return h``;
  if (mode.kind === 'target')
    return h`<div class="slip-warn is-owed" role="alert"><b>Урон ${amount} ждёт цели</b>
      <span>Ход не передан. Выберите цель в списке — или забудьте этот урон.</span>
      <button type="button" class="paper-btn" data-act="fight-next-drop">Забыть урон и передать ход</button></div>`;
  const target = state.fighters.find((f) => f.id === mode.attempt.target);
  return h`<div class="slip-warn is-owed" role="alert"><b>Урон ${amount} не снят</b>
    <span>Ход не передан. Цель: ${target?.name ?? ''}.</span>
    <div class="slip-row"><button type="button" class="paper-btn is-primary is-hurt" data-act="fight-next-apply">Снять ${amount} и передать ход</button>
    <button type="button" class="paper-btn" data-act="fight-next-drop">Забыть урон</button></div></div>`;
}
