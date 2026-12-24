import { CONDITIONS } from '../fight/conditions.ts';
import { h, icon, raw, type Html } from '../html.ts';
import type { Item } from '../data.ts';
import {
  CARD_CONDITIONS,
  effectLine,
  exhaustionOf,
  fromDm,
  MAX_EXHAUSTION,
  marked,
} from './ailments.ts';
import type { Kept } from './hero-state.ts';
import { COINS, coinsOf, NAME_MAX, NOTE_MAX, worthGp, type Coin } from './purse.ts';

/**
 * The card's parts of offline Stage 1360 (ADR 0080), markup only: the conditions under the hit
 * points, the purse, the things found beside the book's equipment, and the sheets for a coin, a
 * found thing, the conditions and a call for a pause. `card-comfort.ts` handles the presses.
 */

const gp = (n: number): string => n.toLocaleString('ru-RU', { maximumFractionDigits: 2 });

/** The marked conditions as tags under the vitals, and what the card does with them. */
/** What ails the hero and what comes of it, in a line: for the page of the board. */
export function ailing(kept: Kept): string {
  const names = marked(kept).map((id) => CONDITIONS[id].name);
  if (exhaustionOf(kept)) names.push(`Истощение ${String(exhaustionOf(kept))}`);
  const comes = effectLine(kept);
  return names.length ? `${names.join(', ')}.${comes ? ` ${comes}` : ''}` : '';
}

export function conditionRow(kept: Kept): Html {
  const dm = kept.fromDm?.conditions ?? [];
  const dmIds = new Set(dm.map((c) => c.id));
  const tags: { readonly name: string; readonly dm: boolean }[] = [
    ...dm
      .filter((c) => c.id !== 'exhaustion')
      .map((c) => ({
        name: `${CONDITIONS[c.id].name}${c.rounds === null ? '' : ` · ${String(c.rounds)} р.`}`,
        dm: true,
      })),
    ...(kept.conditions ?? [])
      .filter((id) => !dmIds.has(id))
      .map((id) => ({ name: CONDITIONS[id].name, dm: false })),
  ];
  const n = exhaustionOf(kept);
  if (n > 0) tags.push({ name: `Истощение ${String(n)}`, dm: dmIds.has('exhaustion') });
  if (kept.concentrating || kept.fromDm?.concentrating)
    tags.push({
      name: kept.concentrating && kept.focus ? `Держит: ${kept.focus}` : 'Концентрация',
      dm: kept.fromDm?.concentrating === true,
    });
  const line = effectLine(kept);
  const words = tags.map((t) => (t.dm ? `${t.name} (от мастера)` : t.name));
  return h`<div class="cond-row">
    <button type="button" class="cond-open" data-p="sheet" data-sheet="conditions" aria-label="Состояния: ${words.length ? words.join(', ') : 'нет'}">
      ${tags.length ? tags.map((t) => h`<span class="cond-tag ${t.dm ? 'is-dm' : ''}" ${t.dm ? raw('title="Поставил мастер в бою"') : ''}>${t.name}</span>`) : h`<span class="cond-none">Состояния</span>`}${icon('plus')}
    </button>
    ${line ? h`<p class="cond-effect">${line}</p>` : ''}
  </div>`;
}

export function pursePanel(kept: Kept): Html {
  return h`<section class="panel purse" aria-label="Кошелёк"><h2>Кошелёк <small class="purse-worth">≈ ${gp(worthGp(kept))} зм</small></h2>
    <div class="coins">${COINS.map(
      (c) =>
        h`<button type="button" class="coin coin-${c.id}" data-p="sheet" data-sheet="coin" data-arg="${c.id}" aria-label="${c.name} монеты: ${coinsOf(kept, c.id)}"><b data-len="${String(coinsOf(kept, c.id)).length}">${coinsOf(kept, c.id)}</b><span>${c.short}</span></button>`,
    )}</div></section>`;
}

/** The book's equipment and, under it, what the player wrote down. */
export function itemsPanel(items: readonly Item[], kept: Kept): Html {
  const found = kept.found ?? [];
  return h`<section class="panel items-panel" aria-label="Снаряжение"><h2>Снаряжение</h2>
    ${items.length ? h`<div class="items">${items.map((item) => h`<article class="item">${item.img ? h`<img src="${item.img.thumb ?? item.img.src}" alt="" />` : ''}<div><h3>${item.name}</h3>${item.description && item.description !== item.name ? h`<p>${item.description}</p>` : ''}</div></article>`)}</div>` : ''}
    <h3 class="found-head">Найдено</h3>
    ${found.length ? h`<ul class="found-list">${found.map((f) => h`<li><button type="button" class="found-item" data-p="sheet" data-sheet="found" data-arg="${f.id}"><b>${f.name}${f.ac ? h` <small>+${f.ac} КД</small>` : ''}</b>${f.note ? h`<span>${f.note}</span>` : ''}</button></li>`)}</ul>` : h`<p class="muted found-empty">Пока ничего. Запишите, что герой нашёл, получил или купил.</p>`}
    <button type="button" class="paper-btn found-add" data-p="sheet" data-sheet="found" data-arg="">${icon('plus')}<span>Записать находку</span></button>
  </section>`;
}

export function coinSheet(kept: Kept, coin: Coin, value: string, why: string | null): Html {
  const c = COINS.find((x) => x.id === coin) ?? COINS[1];
  return h`<p class="sheet-now">В кошельке <b>${coinsOf(kept, c?.id ?? 'gp')}</b> ${c?.short ?? 'зм'}</p>
    <output class="keypad-value" aria-live="polite" aria-label="Число">${value || '0'}</output>
    <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => h`<button type="button" data-p="key" data-key="${n}">${n}</button>`)}
      <button type="button" data-p="key" data-key="clear" aria-label="Стереть всё">×</button>
      <button type="button" data-p="key" data-key="0">0</button>
      <button type="button" data-p="key" data-key="back" aria-label="Стереть цифру">⌫</button></div>
    ${why ? h`<p class="sheet-warn" role="alert">${why}</p>` : ''}
    <div class="sheet-actions is-two">
      <button type="button" class="paper-btn" data-p="coin-apply" data-kind="spend" ${value ? '' : 'disabled'}>Потратить</button>
      <button type="button" class="paper-btn is-primary" data-p="coin-apply" data-kind="gain" ${value ? '' : 'disabled'}>Получить</button>
    </div>`;
}

export function foundSheet(kept: Kept, id: string): Html {
  const f = (kept.found ?? []).find((x) => x.id === id);
  return h`<label class="sheet-field"><span>Что это</span><input class="found-name" type="text" maxlength="${NAME_MAX}" value="${f?.name ?? ''}" autocomplete="off" required /></label>
    <label class="sheet-field"><span>Заметка <small>(необязательно)</small></span><textarea class="found-note" maxlength="${NOTE_MAX}" rows="3">${f?.note ?? ''}</textarea></label>
    <label class="sheet-field"><span>Прибавляет к КД <small>(пока надето)</small></span><select class="found-ac">${[0, 1, 2, 3].map((n) => h`<option value="${n}" ${n === (f?.ac ?? 0) ? 'selected' : ''}>${n ? `+${String(n)}` : 'ничего'}</option>`)}</select></label>
    <div class="sheet-actions">
      ${f ? h`<button type="button" class="paper-btn is-quiet is-hurt found-drop" data-p="found-drop" data-arg="${f.id}">Убрать</button>` : ''}
      <button type="button" class="paper-btn is-quiet" data-p="sheet-close">Отмена</button>
      <button type="button" class="paper-btn is-primary" data-p="found-save" data-arg="${f?.id ?? ''}">Записать</button>
    </div>`;
}

export function conditionsSheet(kept: Kept): Html {
  const dm = fromDm(kept);
  const marked = new Set([
    ...(kept.conditions ?? []),
    ...[...dm].filter((id) => id !== 'exhaustion'),
  ]);
  const n = exhaustionOf(kept);
  return h`<p class="sheet-hint">Отмечайте то, что сказал мастер. Карточка сама добавит помеху или штраф к броскам.${dm.size ? ' Поставленное мастером в бою снимает мастер.' : ''}</p>
    <div class="cond-chips">${CARD_CONDITIONS.map((id) =>
      dm.has(id)
        ? h`<button type="button" class="card-cond is-dm" aria-pressed="true" disabled title="Поставил мастер в бою">${CONDITIONS[id].name} <small>мастер</small></button>`
        : h`<button type="button" class="card-cond" data-p="cond" data-arg="${id}" aria-pressed="${String(marked.has(id))}" title="${CONDITIONS[id].line}">${CONDITIONS[id].name}</button>`,
    )}</div>
    ${[...marked].length ? h`<ul class="card-cond-lines">${[...marked].map((id) => h`<li><b>${CONDITIONS[id].name}.</b> ${CONDITIONS[id].line}</li>`)}</ul>` : ''}
    <div class="cond-step" role="group" aria-label="Истощение">
      <span>Истощение</span>
      <button type="button" data-p="exhaustion" data-delta="-1" aria-label="Истощение меньше" ${n <= 0 ? 'disabled' : ''}>${icon('minus')}</button>
      <b>${n}</b>
      <button type="button" data-p="exhaustion" data-delta="1" aria-label="Истощение больше" ${n >= MAX_EXHAUSTION ? 'disabled' : ''}>${icon('plus')}</button>
      <small>${n ? `к20 −${String(2 * n)}, скорость −${String(5 * n)} фт` : 'нет'}</small>
    </div>
    <button type="button" class="card-cond is-wide" data-p="concentrating" aria-pressed="${String(kept.concentrating === true)}">Концентрация на заклинании</button>
    ${kept.concentrating ? h`<p class="sheet-hint">Получили урон — спасбросок Телосложения, Сл 10 или половина урона (не больше 30). Провал прерывает заклинание.</p>` : ''}
    <div class="sheet-actions"><button type="button" class="paper-btn is-primary" data-p="sheet-close">Готово</button></div>`;
}

export function pauseSheet(answer: string): Html {
  return h`<p>Мастер увидит в книге: «Кто-то за столом просит паузу». Ваше имя не передаётся.</p>
    <p class="sheet-hint">Пауза — чтобы передохнуть, сменить сцену или сказать, что что-то в игре неприятно.</p>
    ${answer ? h`<p class="sheet-warn" role="status" data-pause-answer>${answer}</p>` : ''}
    <div class="sheet-actions">
      <button type="button" class="paper-btn is-quiet" data-p="sheet-close">${answer ? 'Закрыть' : 'Отмена'}</button>
      ${answer ? '' : h`<button type="button" class="paper-btn is-primary" data-p="pause-send">Попросить паузу</button>`}
    </div>`;
}
