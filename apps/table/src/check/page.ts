import { note, saveDiaryToFile } from '../diary/diary.ts';
import { h, icon } from '../html.ts';
import { probeAll } from './probes.ts';
import {
  checkLine,
  MARK_WORDS,
  ROLE_NAMES,
  ROLES,
  VERDICTS,
  verdictOf,
  type Probe,
} from './verdict.ts';

/**
 * «Проверка устройства» (`#check`, offline Stage 1670, ADR 0106): opened on a phone, a tablet or a
 * TV's own browser, the page says whether it will do for the DM's book, the TV and a player's
 * card, and what each thing the table uses means here. The result goes to the evening's diary, and
 * the diary to a file from here, so a phone that never opens the shelf can send it too.
 */
const SIGNS = { ok: '✓', weak: '!', no: '✕', info: 'i' } as const;

function verdicts(probes: readonly Probe[]): string {
  return h`<ul class="check-roles">${ROLES.map((role) => {
    const verdict = verdictOf(probes, role);
    return h`<li class="check-role is-${verdict}"><span class="check-sign" aria-hidden="true">${SIGNS[verdict]}</span><b>${ROLE_NAMES[role]}</b><span>${VERDICTS[verdict]}</span></li>`;
  })}</ul>`.text;
}

function list(probes: readonly Probe[]): string {
  return h`<ul class="check-list">${probes.map(
    (p) =>
      h`<li class="check-item is-${p.mark}" data-probe="${p.id}"><span class="check-sign" aria-hidden="true">${SIGNS[p.mark]}</span><div><b>${p.title}</b> <span class="check-mark">${MARK_WORDS[p.mark]}</span><p>${p.said}</p></div></li>`,
  )}</ul>`.text;
}

export function mountCheck(app: HTMLElement): () => void {
  document.title = 'Проверка устройства · Стол без сети';
  app.innerHTML = h`<div class="start check">
    <header class="start-head">
      <span class="eyebrow">Living Tabletop World</span>
      <h1>Проверка устройства</h1>
      <p class="lede">Подходит ли этот телефон, планшет или телевизор для стола: для книги мастера, для экрана стола и для карточки игрока.</p>
    </header>
    <section class="check-result" aria-live="polite" aria-busy="true"><p class="muted">Проверяем…</p></section>
    <div class="check-acts">
      <button type="button" class="cast" data-check-again>Проверить ещё раз</button>
      <button type="button" class="cast" data-check-save>${icon('flag')}<span>Сохранить отчёт и дневник в файл</span></button>
      <a class="cast" href="#start">${icon('book')}<span>К полке</span></a>
    </div>
    <p class="muted check-foot">Отчёт ложится в дневник этого устройства. Файл никуда не отправляется сам: пришлите его тому, кто готовит стол.</p>
  </div>`.text;
  const result = app.querySelector<HTMLElement>('.check-result');
  let alive = true;
  const run = async () => {
    if (!result) return;
    result.setAttribute('aria-busy', 'true');
    const probes = await probeAll();
    if (!alive) return;
    note('check', checkLine(probes));
    result.innerHTML = `${verdicts(probes)}${list(probes)}`;
    result.setAttribute('aria-busy', 'false');
  };
  const onClick = (event: MouseEvent) => {
    const target = event.target as Element;
    if (target.closest('[data-check-again]')) void run();
    else if (target.closest('[data-check-save]')) saveDiaryToFile();
  };
  app.addEventListener('click', onClick);
  void run();
  return () => {
    alive = false;
    app.removeEventListener('click', onClick);
  };
}
