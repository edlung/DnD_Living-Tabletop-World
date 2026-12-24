import { helpSheet } from './card-help.ts';
import { FONT, fontControls } from './font-of-magic.ts';
import { beastsPanel } from './beasts.ts';
import type { Sheet } from '../data.ts';
import { h, icon, raw, type Html } from '../html.ts';
import { mod, signed } from '../words.ts';
import { NAME_MAX } from '../hero-names.ts';
import { castSheet } from './card-cast.ts';
import { featuresAt, RECHARGE, type Feature } from './features.ts';
import { hitDice, hitDieRefusal, usesLeft, type Kept } from './hero-state.ts';
import { coinSheet, conditionsSheet, foundSheet, pauseSheet } from './card-belongings.ts';
import { COINS, isCoin } from './purse.ts';

/**
 * The parts of the hero's card added in offline Stage 1350: the class features with their uses,
 * the rests, and the paper sheet over the card for hit points by a number, a Short Rest and a Long
 * Rest. Markup only; `card.ts` handles the presses.
 */

/** «из 31» and, when the hero has them, the temporary hit points under the number. */
export function hpNote(kept: Kept, max: number): Html {
  const temp = kept.temp ?? 0;
  return h`<small>из ${max}</small>${temp > 0 ? h`<small class="hp-temp">+${temp} врем.</small>` : ''}`;
}

function usesRow(feature: Feature, kept: Kept): Html {
  if (!feature.uses) return raw('');
  const { max, recharge } = feature.uses;
  const left = usesLeft(kept, feature.id, max);
  return h`<div class="feature-uses" role="group" aria-label="${feature.name}: осталось ${left} из ${max}">
    ${Array.from({ length: max }, (_v, i) => {
      const spent = i >= left;
      return h`<button type="button" class="slot ${spent ? 'is-spent' : ''}" data-p="use" data-id="${feature.id}" data-i="${i}" aria-pressed="${String(spent)}" aria-label="${spent ? 'Вернуть использование' : 'Отметить использование'}"></button>`;
    })}
    <small><b>осталось ${left} из ${max}</b> · ${max === 1 ? RECHARGE[recharge].replace('возвращаются', 'возвращается') : RECHARGE[recharge]}</small>
  </div>`;
}

function actionButton(feature: Feature, all: readonly Feature[], kept: Kept): Html {
  const action = feature.action;
  if (!action) return raw('');
  const pays = action.spends ? all.find((f) => f.id === action.spends) : undefined;
  const none = pays?.uses ? usesLeft(kept, pays.id, pays.uses.max) === 0 : false;
  return h`<button type="button" class="roll-pill" data-p="feature" data-id="${feature.id}" ${action.combat ? 'data-combat' : ''} ${none ? 'data-spent' : ''} ${none || (action.combat && kept.hp === 0) ? 'disabled' : ''}>${action.label}: ${action.formula}</button>`;
}

export function featuresPanel(sheet: Sheet, kept: Kept): Html {
  const all = featuresAt(sheet);
  if (all.length === 0) return raw('');
  const title = all.some((f) => f.from) ? 'Умения класса и подкласса' : 'Умения класса';
  return h`<section class="panel features" aria-label="${title}"><h2>${title}</h2>
    <div class="feature-list">${all.map(
      (f) =>
        h`<article class="feature" data-feature="${f.id}"><h3>${f.name}${f.from ? h` <small class="feature-from">${f.from}</small>` : ''}</h3><p>${f.text}</p>${usesRow(f, kept)}${f.id === FONT ? fontControls(sheet, kept) : ''}${actionButton(f, all, kept)}</article>`,
    )}</div>${beastsPanel(sheet)}</section>`;
}

/** The rests, for every hero: the Hit Point Dice left and the two rests' buttons. */
export function restPanel(sheet: Sheet, kept: Kept): Html {
  const dice = hitDice(sheet, kept);
  return h`<section class="panel rests" aria-label="Отдых"><h2>Отдых <small class="dice-left">кости хитов: ${dice.left} из ${dice.total} · к${dice.sides}</small></h2>
    <div class="rest-buttons">
      <button type="button" class="paper-btn" data-p="sheet" data-sheet="short">Короткий отдых</button>
      <button type="button" class="paper-btn" data-p="sheet" data-sheet="long">Долгий отдых</button>
    </div></section>`;
}

/** Heroic Inspiration beside the level: on or off with a press. */
export function inspirationChip(kept: Kept): Html {
  return h`<button type="button" class="inspiration" data-p="inspired" aria-pressed="${String(kept.inspired === true)}" title="Героическое вдохновение: перебросить один к20">${icon('flag')}<span>Вдохновение</span></button>`;
}

export type SheetKind =
  | 'hp'
  | 'short'
  | 'long'
  | 'coin'
  | 'found'
  | 'conditions'
  | 'pause'
  | 'help'
  | 'leave'
  | 'cast'
  | 'name'
  | 'rise';

const shell = (title: string, body: Html): Html =>
  h`<div class="player-sheet-back" data-p="sheet-close"></div>
  <div class="player-sheet panel" role="dialog" aria-modal="true" aria-label="${title}">
    <header class="sheet-head"><h2>${title}</h2><button type="button" class="sheet-x" data-p="sheet-close" aria-label="Закрыть">${icon('close')}</button></header>
    ${body}
  </div>`;

function hpSheet(kept: Kept, max: number, value: string): Html {
  const temp = kept.temp ?? 0;
  return shell(
    'Хиты',
    h`<p class="sheet-now">Сейчас <b>${kept.hp}</b> из ${max}${temp > 0 ? h` · временных <b>${temp}</b>` : ''}</p>
    <output class="keypad-value" aria-live="polite" aria-label="Число">${value || '0'}</output>
    <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => h`<button type="button" data-p="key" data-key="${n}">${n}</button>`)}
      <button type="button" data-p="key" data-key="clear" aria-label="Стереть всё">×</button>
      <button type="button" data-p="key" data-key="0">0</button>
      <button type="button" data-p="key" data-key="back" aria-label="Стереть цифру">⌫</button></div>
    <div class="sheet-actions is-three">
      <button type="button" class="paper-btn is-primary is-hurt" data-p="hp-apply" data-kind="damage" ${value ? '' : 'disabled'}>Урон</button>
      <button type="button" class="paper-btn is-primary" data-p="hp-apply" data-kind="heal" ${value ? '' : 'disabled'}>Лечение</button>
      <button type="button" class="paper-btn" data-p="hp-apply" data-kind="temp" ${value ? '' : 'disabled'}>Временные</button>
    </div>
    <p class="sheet-hint">Урон сначала снимает временные хиты. Временные не складываются: остаётся большее.</p>`,
  );
}

const warned = (note: string | null): Html | '' =>
  note ? h`<p class="sheet-warn" role="alert">${note}</p>` : '';

function shortSheet(sheet: Sheet, kept: Kept, max: number, note: string | null): Html {
  const dice = hitDice(sheet, kept);
  const why = hitDieRefusal(sheet, kept, max);
  const back = featuresAt(sheet).filter(
    (f) => f.uses && f.uses.recharge !== 'long' && (kept.uses?.[f.id] ?? 0) > 0,
  );
  // A Warlock's Pact Magic slots come back with the Short Rest (offline Stage 1639).
  const pact =
    sheet.classes[0]?.classId === 'warlock' && kept.slots.some((spent) => spent > 0)
      ? ['ячейки договора']
      : [];
  const returns = [...back.map((f) => f.name), ...pact];
  const recovery = featuresAt(sheet).find((f) => f.id === 'arcane-recovery');
  return shell(
    'Короткий отдых',
    h`${warned(note)}<p class="sheet-now">Хиты <b class="sheet-hp">${kept.hp}</b> из ${max}</p>
    <p class="sheet-hint">Каждая брошенная кость тратится сразу. Полученные хиты сохранятся при закрытии.</p><div class="rest-dice">
      <span>Кости хитов: <b>${dice.left}</b> из ${dice.total} · к${dice.sides} ${signed(mod(sheet.abilities.con))}</span>
      <button type="button" class="roll-pill" data-p="hit-die" ${why ? 'disabled' : ''}>Бросить кость хитов</button>
    </div>
    ${why ? h`<p class="sheet-hint">${why}.</p>` : h`<p class="sheet-hint">Час отдыха. Тратьте кости по одной, сколько нужно.</p>`}
    ${returns.length ? h`<p>В конце отдыха вернутся: ${returns.join(', ')}.</p>` : ''}
    ${recovery && usesLeft(kept, recovery.id, 1) > 0 && sheet.spellSlots.max.some((n) => n > 0) ? h`<p class="sheet-hint">${recovery.name}: ${recovery.text}</p>` : ''}
    <div class="sheet-actions">
      <button type="button" class="paper-btn is-quiet" data-p="sheet-close">Закрыть</button>
      <button type="button" class="paper-btn is-primary" data-p="short-end">Отдых окончен</button>
    </div>`,
  );
}

function longSheet(
  sheet: Sheet,
  kept: Kept,
  max: number,
  gentle: boolean,
  note: string | null,
): Html {
  const spellcaster = sheet.spellSlots.max.some((n) => n > 0);
  return shell(
    'Долгий отдых',
    h`${warned(note)}<p>Восемь часов отдыха. Вернётся всё:</p>
    <ul class="rest-list">
      <li>хиты до ${max}${(kept.temp ?? 0) > 0 ? ', временные хиты пропадут' : ''}</li>
      <li>все кости хитов</li>
      ${spellcaster ? h`<li>все ячейки заклинаний</li>` : ''}
      ${featuresAt(sheet).some((f) => f.uses) ? h`<li>все использования умений</li>` : ''}
      ${kept.hp === 0 && !gentle ? h`<li>спасброски от смерти начнутся заново</li>` : ''}
    </ul>
    <div class="sheet-actions">
      <button type="button" class="paper-btn is-quiet" data-p="sheet-close">Отмена</button>
      <button type="button" class="paper-btn is-primary" data-p="long-end">Отдохнуть</button>
    </div>`,
  );
}

/** What an open sheet shows besides its kind: the keypad's number, the coin or the found thing, a
 * refusal or an answer to say. */
export interface SheetState {
  readonly value: string;
  readonly arg: string;
  readonly note: string | null;
  /** A page drawn by its own part of the card. */
  readonly page?: Html;
}

export function sheetMarkup(
  kind: SheetKind,
  sheet: Sheet,
  kept: Kept,
  max: number,
  at: SheetState = { value: '', arg: '', note: null },
  gentle = false,
  paths = false,
): Html {
  switch (kind) {
    case 'hp':
      return hpSheet(kept, max, at.value);
    case 'short':
      return shortSheet(sheet, kept, max, at.note);
    case 'long':
      return longSheet(sheet, kept, max, gentle, at.note);
    case 'coin': {
      const coin = isCoin(at.arg) ? at.arg : 'gp';
      const name = COINS.find((c) => c.id === coin)?.name ?? 'Монеты';
      return shell(`${name} монеты`, coinSheet(kept, coin, at.value, at.note));
    }
    case 'found':
      return shell(
        (kept.found ?? []).some((f) => f.id === at.arg) ? 'Находка' : 'Записать находку',
        foundSheet(kept, at.arg),
      );
    case 'conditions':
      return shell('Состояния', conditionsSheet(kept));
    case 'name':
      return shell(
        'Имя героя',
        h`<label class="sheet-field"><span>Как зовут героя за этим столом</span><input class="found-name hero-called" type="text" maxlength="${NAME_MAX}" value="${at.arg}" autocomplete="off" enterkeyhint="done" /></label>
        <p class="sheet-hint">Имя увидят мастер и стол. Пустое поле вернёт прежнее.</p>
        <div class="sheet-actions"><button type="button" class="paper-btn is-quiet" data-p="sheet-close">Отмена</button><button type="button" class="paper-btn is-primary" data-p="name-save">Записать</button></div>`,
      );
    case 'cast':
      return shell('Какой ячейкой?', castSheet(sheet, kept, at.arg));
    case 'rise':
      return shell('Чем вырос герой', at.page ?? raw(''));
    case 'pause':
      return shell('Попросить паузу', pauseSheet(at.note ?? ''));
    case 'help':
      return shell('Как играть', helpSheet(gentle, paths));
    case 'leave':
      // The arrow in the head left the card at one touch (playtest 2026-12-09, finding 24).
      return shell(
        'Сменить героя?',
        h`<p>Откроется выбор героя этой книги. Этот герой останется на телефоне — с хитами, вещами и записями; к нему можно вернуться.</p>
        <div class="sheet-actions">
          <button type="button" class="paper-btn is-quiet" data-p="sheet-close">Остаться</button>
          <a class="paper-btn is-primary" href="${at.arg}">Сменить героя</a>
        </div>`,
      );
  }
}
