import { h, type Html } from '../html.ts';
import type { FightState, Fighter } from '../link.ts';
import { setInitiative } from './fight-mend.ts';

/**
 * One sheet for every initiative (study of 2026-12-28, proposal 7): a table that throws its own dice
 * says four numbers in a row, and they are written in a column, not on four cards. An empty line
 * leaves the number the book has thrown.
 */
const row = (f: Fighter): Html =>
  h`<li data-k="${f.id}"><label>${f.img ? h`<img src="${f.img}" alt="" />` : ''}<span>${f.name}</span><input type="number" inputmode="numeric" min="0" max="60" data-init="${f.id}" placeholder="${f.init}" autocomplete="off" aria-label="Инициатива: ${f.name}" /></label></li>`;

export function orderSlip(state: FightState, back: Html): Html {
  const heroes = state.fighters.filter((f) => f.kind === 'hero');
  const others = state.fighters.filter((f) => f.kind !== 'hero');
  return h`${back}<header class="slip-head"><div><h3>Инициатива</h3></div></header>
    <p class="muted small">Впишите, что назвали игроки: кубик вместе с бонусом. Пустая строка оставит число книги.</p>
    <ul class="init-list">${heroes.map(row)}</ul>
    <details data-k="init-others"><summary>Противники</summary><ul class="init-list">${others.map(row)}</ul></details>
    <div class="slip-row"><button type="button" class="paper-btn is-primary" data-act="fight-order-set">Готово</button></div>`;
}

/** The numbers that were written, one after another; the state itself when none was. */
export function orderTyped(state: FightState, slip: Element | null): FightState {
  let next = state;
  for (const field of slip?.querySelectorAll<HTMLInputElement>('[data-init]') ?? []) {
    const n = Number(field.value);
    if (field.value.trim() === '' || !Number.isFinite(n)) continue;
    next = setInitiative(
      next,
      field.dataset['init'] ?? '',
      Math.max(0, Math.min(60, Math.round(n))),
    );
  }
  return next;
}
