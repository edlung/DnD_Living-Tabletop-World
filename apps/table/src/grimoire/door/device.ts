import {
  checkLine,
  MARK_WORDS,
  ROLE_NAMES,
  ROLES,
  VERDICTS,
  verdictOf,
  type Probe,
} from '../../check/verdict.ts';
import { probeAll } from '../../check/probes.ts';
import { note, saveDiaryToFile } from '../../diary/diary.ts';
import { h, must, type Html } from '../../html.ts';
import { ink, ornament, sign } from '../kit.ts';
import { keepOpen, markMore, patch, watchScroll } from '../view.ts';

/**
 * What this device is good for (ADR 0106): the book, the table, a hero's sheet. It stands in the
 * drawer, and on a page of its own (`#check`) for a phone or a TV that opens nothing else.
 */
export function deviceVerdicts(probes: readonly Probe[], open = false): Html {
  return h`<ul class="drawer-list is-check">${ROLES.map((role) => {
    const mark = verdictOf(probes, role);
    return h`<li class="is-${mark}" data-k="r-${role}"><span>${role === 'player' ? 'Лист игрока' : ROLE_NAMES[role]}</span><b>${VERDICTS[mark]}</b></li>`;
  })}</ul>${open ? probesList(probes) : h`<details data-k="probes"><summary>Подробно</summary>${probesList(probes)}</details>`}`;
}
const probesList = (probes: readonly Probe[]): Html =>
  h`<dl class="drawer-probes">${probes.map((p) => h`<div class="is-${p.mark}" data-probe="${p.id}"><dt>${p.title}${MARK_WORDS[p.mark] ? h`<b>${MARK_WORDS[p.mark]}</b>` : ''}</dt><dd>${p.said}</dd></div>`)}</dl>`;

const sheet = (probes: readonly Probe[] | null): Html =>
  h`<a class="back ink" href="#start">${sign('turn')}<span>К полке</span></a>
  <main class="drawer-sheet is-one"><header><h1>Проверка устройства</h1>${ornament('line')}</header>
    <div class="drawer-parts scroll" tabindex="0" aria-label="Что умеет это устройство"><section data-k="device" aria-live="polite" aria-busy="${String(probes === null)}">
      <p>Годится ли этот экран для книги мастера, для стола и для листа игрока.</p>
      ${probes ? deviceVerdicts(probes, true) : h`<p class="soft">Проверяю…</p>`}
      <p class="words">${ink({ act: 'again' }, 'Проверить ещё раз', { mark: 'eye', off: probes === null })}${ink({ act: 'report' }, 'Сохранить отчёт в файл', { mark: 'letter' })}</p>
      <p class="soft">Файл никуда не уходит сам: перешлите его тому, кто готовит стол.</p></section></div></main>`;

export function mountDevice(host: HTMLElement): () => void {
  document.title = 'Проверка устройства';
  host.innerHTML = '<div class="door is-drawer"></div>';
  const root = must<HTMLElement>(host, '.door');
  let alive = true;
  const run = async () => {
    patch(root, sheet(null));
    const probes = await probeAll();
    if (!alive) return;
    note('check', checkLine(probes));
    patch(root, sheet(probes));
    markMore(root);
  };
  root.addEventListener('click', (event) => {
    const act = (event.target as Element).closest<HTMLElement>('[data-act]')?.dataset['act'];
    if (act === 'again') void run();
    if (act === 'report') saveDiaryToFile();
  });
  keepOpen(root);
  watchScroll(root);
  void run();
  return () => {
    alive = false;
    host.innerHTML = '';
  };
}
