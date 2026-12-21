import type { Ability } from '../data.ts';
import { h, icon, type Html } from '../html.ts';
import type { FightState } from '../link.ts';
import { ABILITIES } from '../words.ts';
import { damage, isOut } from './fight-state.ts';
import type { Mode, Ui } from './fight-ui.ts';

/**
 * Damage to several figures at once (offline Stage 1580): a burst of flame, a collapsing bridge.
 * The DM opens «По области» and goes two steps, as an attack does: who is caught — one press the
 * whole damage, a second press half of it (the figure saved), a third takes the mark off — then
 * the number, typed once, and «Нанести». Each figure is hurt by the fight's own `damage`, so a foe's hit points fall, a hero's
 * hit is said for the table as ever, and a concentration check is asked for. One step of «Отменить»
 * takes the whole burst back. «Попросить спасбросок на телефонах» asks the heroes' phones first
 * (ADR 0096), where the relay is.
 */
export type Caught = 'full' | 'half';
type Area = Extract<Mode, { kind: 'area' }>;

const NEXT: Readonly<Record<string, Caught | null>> = { none: 'full', full: 'half', half: null };

export function toggled(mode: Area, id: string): Area {
  const next = NEXT[mode.hit[id] ?? 'none'];
  const hit = Object.fromEntries(Object.entries(mode.hit).filter(([key]) => key !== id));
  return { ...mode, hit: next ? { ...hit, [id]: next } : hit };
}

/** The burst applied: who was hurt by how much, and the concentration checks it asks for. */
export function burst(
  state: FightState,
  amount: number,
  hit: Readonly<Record<string, Caught>>,
  by?: string,
): { readonly state: FightState; readonly checks: readonly string[] } {
  const whole = Math.max(0, Math.floor(amount));
  let next = state;
  const checks: string[] = [];
  for (const f of state.fighters) {
    const caught = hit[f.id];
    if (!caught) continue;
    const done = damage(next, f.id, caught === 'half' ? Math.floor(whole / 2) : whole, by);
    next = done.state;
    if (done.concentration !== null)
      checks.push(`${f.name}: концентрация, Телосложение Сл ${String(done.concentration)}`);
  }
  return { state: next, checks };
}

const SAVES = JSON.stringify(ABILITIES.map((ability: Ability) => ({ kind: 'save', ability })));
const WORD: Readonly<Record<Caught, string>> = { full: 'весь урон', half: 'половина' };
const MARK: Readonly<Record<Caught, string>> = { full: 'весь', half: '½' };

export function areaSlip(state: FightState, mode: Area, canAsk: boolean): Html {
  const marked = Object.values(mode.hit);
  const head = h`<header class="slip-head"><div><span class="eyebrow">Бой</span><h3>Урон по области</h3>${mode.by ? h`<p>${state.fighters.find((f) => f.id === mode.by)?.name} · ${mode.value || '…'} урона</p>` : ''}</div></header>`;
  if (mode.step === 'who')
    return h`<button type="button" class="slip-back" data-act="fight-idle">${icon('left')}<span>Назад</span></button>
    ${head}
    <div class="by-row" role="group" aria-label="Источник урона"><button type="button" class="by-chip" data-act="fight-area-by" aria-pressed="${String(!mode.by)}">Окружение</button>
    ${state.fighters.filter((x) => x.kind === 'hero').map((f) => h`<button type="button" class="by-chip" data-act="fight-area-by" data-id="${f.id}" aria-pressed="${String(mode.by === f.id)}">${f.name}</button>`)}</div>
    <p class="muted small">Кого задело: первое нажатие — весь урон, второе — половина (спасся), третье снимает отметку. Можно отмечать и на карте.</p>
    <ul class="area-list">${state.fighters
      .filter((f) => !isOut(f))
      .map((f) => {
        const caught = mode.hit[f.id];
        return h`<li><button type="button" class="area-pick ${caught ? `is-${caught}` : ''}" data-act="fight-area-pick" data-id="${f.id}" aria-pressed="${String(Boolean(caught))}" aria-label="${f.name}: ${caught ? WORD[caught] : 'не задет'}">
          <span>${f.name}</span><b>${caught ? MARK[caught] : ''}</b></button></li>`;
      })}</ul>
    ${canAsk ? h`<button type="button" class="paper-btn area-ask" data-act="ask-roll" data-ways="${SAVES}">${icon('people')}<span>Попросить спасбросок на телефонах</span></button>` : ''}
    <button type="button" class="paper-btn is-primary area-next" data-act="fight-area-step" data-step="how" ${marked.length ? '' : 'disabled'}>Дальше: урон</button>`;
  const half = marked.filter((caught) => caught === 'half').length;
  return h`<button type="button" class="slip-back" data-act="fight-area-step" data-step="who">${icon('left')}<span>Кого задело</span></button>
    ${head}
    <p class="muted small">Задето: ${marked.length}${half ? `, из них половину получат: ${String(half)}` : ''}.</p>
    <output class="keypad-value" aria-live="polite" aria-label="Урон">${mode.value || '0'}</output>
    <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => h`<button type="button" data-act="fight-area-key" data-key="${n}">${n}</button>`)}
      <button type="button" data-act="fight-area-key" data-key="back" aria-label="Стереть">⌫</button>
      <button type="button" data-act="fight-area-key" data-key="0">0</button>
      <button type="button" class="is-ok" data-act="fight-area-apply" ${mode.value && marked.length ? '' : 'disabled'}>Нанести</button></div>`;
}

/**
 * The burst's presses: 'ui' when only the slip changed, a state when the burst was applied, null
 * when the press was not the burst's.
 */
export function areaPress(
  act: string,
  target: HTMLElement,
  state: FightState,
  ui: Ui,
): FightState | 'ui' | null {
  if (act === 'fight-area') {
    const source = ui.mode;
    const roll =
      source.kind === 'target'
        ? source
        : source.kind === 'result' && !source.attempt.applied
          ? source.attempt
          : null;
    ui.mode = {
      kind: 'area',
      step: 'who',
      hit: {},
      value: roll?.damage ? String(roll.damage) : '',
      ...(roll?.damage ? { by: roll.attacker } : {}),
    };
    ui.notice = null;
    return 'ui';
  }
  const mode = ui.mode;
  if (mode.kind !== 'area') return null;
  if (act === 'fight-area-by') {
    const by = target.dataset['id'];
    const { step, value, hit } = mode;
    ui.mode = { kind: 'area', step, value, hit, ...(by ? { by } : {}) };
    return 'ui';
  }
  if (act === 'fight-area-pick') {
    ui.mode = toggled(mode, target.dataset['id'] ?? '');
    return 'ui';
  }
  if (act === 'fight-area-step') {
    const step = target.dataset['step'] === 'how' && Object.keys(mode.hit).length ? 'how' : 'who';
    ui.mode = { ...mode, step };
    return 'ui';
  }
  if (act === 'fight-area-key') {
    const key = target.dataset['key'] ?? '';
    const value = key === 'back' ? mode.value.slice(0, -1) : `${mode.value}${key}`.slice(0, 3);
    ui.mode = { ...mode, value: value.replace(/^0+(?=\d)/, '') };
    return 'ui';
  }
  if (act !== 'fight-area-apply' || !mode.value || !Object.keys(mode.hit).length) return null;
  const done = burst(state, Number(mode.value), mode.hit, mode.by);
  ui.mode = { kind: 'idle' };
  ui.notice = done.checks.length ? done.checks.join('; ') : null;
  return done.state;
}
