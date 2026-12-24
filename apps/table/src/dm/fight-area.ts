import type { Ability } from '../data.ts';
import { h, icon, type Html } from '../html.ts';
import type { Fighter, FightState } from '../link.ts';
import { ABILITIES, ABILITY } from '../words.ts';
import { damage, isOut, write } from './fight-state.ts';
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
  // The table hears of everyone it caught, not only of the last.
  const names = state.fighters.filter((f) => hit[f.id]).map((f) => f.name);
  if (names.length > 1 && next !== state)
    next = { ...next, event: `Удар по области задел: ${names.join(', ')}` };
  return { state: next, checks };
}

/** Which heroes of those marked can be asked by phone: their keys, for the slip that asks. */
const askedOf = (state: FightState, mode: Area): readonly string[] =>
  state.fighters
    .filter((f) => f.kind === 'hero' && !f.byDm && mode.hit[f.id])
    .map((f) => f.source ?? f.id);

/** Whom the book throws for: everyone marked whose player holds no phone, foes above all. */
const throwsFor = (state: FightState, mode: Area): readonly Fighter[] =>
  state.fighters.filter(
    (f) => mode.hit[f.id] && mode.heard?.[f.id] === undefined && (f.kind !== 'hero' || f.byDm),
  );

/** Their saves against the spell, all at once: whoever saved takes half. */
export function saveForThem(state: FightState, mode: Area, thrown: (f: Fighter) => number): Area {
  const { ask } = mode;
  if (!ask) return mode;
  const heard = { ...mode.heard };
  const hit: Record<string, Caught> = { ...mode.hit };
  const spared: string[] = [];
  for (const f of throwsFor(state, mode)) {
    const got = thrown(f);
    heard[f.id] = got;
    if (got < ask.dc) hit[f.id] = 'full';
    else if (ask.negates) spared.push(f.id);
    else hit[f.id] = 'half';
  }
  for (const id of spared) Reflect.deleteProperty(hit, id);
  return { ...mode, heard, hit };
}

/** The number a phone answered with: beside a spell's difficulty it says itself what comes of it. */
function answerWords(mode: Area, id: string): string {
  const got = mode.heard?.[id];
  if (got === undefined) return '';
  if (!mode.ask) return `бросок ${String(got)}`;
  return `бросок ${String(got)}, ${got >= mode.ask.dc ? 'спасся' : 'не спасся'}`;
}

/** Whoever is likelier caught stands first: the other side of the one who strikes. */
function foesFirst(state: FightState, { by }: Area): readonly Fighter[] {
  const side = state.fighters.find((f) => f.id === by)?.side;
  return side
    ? [
        ...state.fighters.filter((f) => f.side !== side),
        ...state.fighters.filter((f) => f.side === side),
      ]
    : state.fighters;
}

/** Everyone it caught threw and was spared: there is no damage to deal, only a word to write down. */
const allSaved = (mode: Area): boolean =>
  Boolean(mode.ask) && !Object.keys(mode.hit).length && Object.keys(mode.heard ?? {}).length > 0;

const SAVES = JSON.stringify(ABILITIES.map((ability: Ability) => ({ kind: 'save', ability })));
const WORD: Readonly<Record<Caught, string>> = { full: 'весь урон', half: 'половина' };
const MARK: Readonly<Record<Caught, string>> = { full: 'весь', half: '½' };

export function areaSlip(state: FightState, mode: Area, canAsk: boolean): Html {
  const marked = Object.values(mode.hit);
  const head = h`<header class="slip-head"><div><span class="eyebrow">Бой</span><h3>${mode.ask?.title ?? 'Урон по области'}</h3>${mode.by ? h`<p>${state.fighters.find((f) => f.id === mode.by)?.name} · ${mode.value || '…'} урона${mode.ask ? ` · спасбросок: ${ABILITY[mode.ask.ability].name}, Сл ${String(mode.ask.dc)}` : ''}</p>` : ''}</div></header>`;
  if (mode.step === 'who')
    return h`<button type="button" class="slip-back" data-act="fight-idle">${icon('left')}<span>Назад</span></button>
    ${head}
    <div class="by-row" role="group" aria-label="Чей урон"><span>Чей урон:</span><button type="button" class="by-chip" data-act="fight-area-by" aria-pressed="${String(!mode.by)}">Окружение</button>
    ${state.fighters.filter((x) => x.kind === 'hero').map((f) => h`<button type="button" class="by-chip" data-act="fight-area-by" data-id="${f.id}" aria-pressed="${String(mode.by === f.id)}">${f.name}</button>`)}</div>
    <p class="muted small">Коснитесь тех, кого задело, здесь или на карте. Второе касание: половина урона, третье: не задет.</p>
    <ul class="area-list">${foesFirst(state, mode)
      .filter((f) => !isOut(f))
      .map((f) => {
        const caught = mode.hit[f.id];
        return h`<li><button type="button" class="area-pick ${caught ? `is-${caught}` : ''}" data-act="fight-area-pick" data-id="${f.id}" aria-pressed="${String(Boolean(caught))}" aria-label="${f.name}: ${caught ? WORD[caught] : 'не задет'}">
          <span>${f.name}${answerWords(mode, f.id) ? h` <small>${answerWords(mode, f.id)}</small>` : ''}</span><b>${caught ? MARK[caught] : ''}</b></button></li>`;
      })}</ul>
    ${mode.ask ? h`<button type="button" class="paper-btn area-ask" data-act="fight-area-saves" ${throwsFor(state, mode).length ? '' : 'disabled'}>${icon('dice')}<span>Бросить спасброски за тех, у кого нет телефона</span></button>` : ''}
    ${canAsk ? h`<button type="button" class="paper-btn area-ask" data-act="ask-roll" data-ways="${mode.ask ? JSON.stringify([{ kind: 'save', ability: mode.ask.ability, dc: mode.ask.dc }]) : SAVES}" data-who="${JSON.stringify(askedOf(state, mode))}">${icon('people')}<span>Попросить спасбросок на телефонах</span></button>` : ''}
    ${
      allSaved(mode)
        ? h`<p class="muted small" role="status">Все спаслись, урона нет.</p><button type="button" class="paper-btn is-primary area-next" data-act="fight-area-none">Записать и дальше</button>`
        : h`<button type="button" class="paper-btn is-primary area-next" data-act="fight-area-step" data-step="how" ${marked.length ? '' : 'disabled'}>Дальше: урон</button>`
    }`;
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
    ui.mode = { ...mode, by: by ?? '' };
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
  if (act === 'fight-area-none') {
    const by = state.fighters.find((f) => f.id === mode.by)?.name;
    ui.mode = { kind: 'idle' };
    ui.notice = null;
    return write(state, {
      text: `${by ? `${by}, ` : ''}${mode.ask?.title ?? 'удар по области'}: все спаслись, урона нет`,
      public: true,
    });
  }
  if (act !== 'fight-area-apply' || !mode.value || !Object.keys(mode.hit).length) return null;
  const done = burst(state, Number(mode.value), mode.hit, mode.by);
  ui.mode = { kind: 'idle' };
  ui.notice = done.checks.length ? done.checks.join('; ') : null;
  return done.state;
}
