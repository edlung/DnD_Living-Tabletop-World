import type { Build } from '../builds/builds.ts';
import type { Campaign } from '../data.ts';
import { buildFor, chooseBuild, chosenBuild, CLASS_ORDER } from '../hero-class.ts';
import { h, icon } from '../html.ts';
import { CLASSES } from '../words.ts';

/**
 * A hero's class on its page in the DM's book (offline Stage 1680, ADR 0107): «Класс» beside the
 * name opens a slip of the twelve classes; a press gives the hero that class, built for what the
 * book says of the hero, and the book opens again with it everywhere — the page, «Кто играет», the
 * fight, the printed sheet and the hero's QR code. The book's own class takes the choice off.
 */
export function classButton(heroKey: string): string {
  return h`<button type="button" class="cast is-quiet class-edit" data-act="hero-class" data-hero="${heroKey}" aria-label="Класс героя: изменить" title="Дать герою класс, который выбрал игрок">${icon('sword')}<span>Класс</span></button>`
    .text;
}

export function classAction(campaign: Campaign, act: string, target: HTMLElement): boolean {
  if (act !== 'hero-class') return false;
  const hero = campaign.heroes.find((x) => x.key === target.dataset['hero']);
  const dm = target.closest<HTMLElement>('.dm');
  if (!hero || !dm) return false;
  dm.querySelector('.class-editor')?.remove();
  const now = hero.sheet.classes[0]?.classId ?? '';
  const own = hero.bookClass ?? now;
  const layer = document.createElement('div');
  layer.className = 'book-overlay note-editor class-editor';
  layer.innerHTML =
    h`<div class="book-slip" role="dialog" aria-modal="true" aria-labelledby="class-title">
    <header class="slip-top"><div><span class="eyebrow">${hero.name} · в книге: ${CLASSES[own] ?? own}</span><h3 id="class-title">Класс героя</h3></div>
      <button type="button" class="slip-x" data-class="cancel" aria-label="Закрыть">${icon('close')}</button></header>
    <div class="class-grid" role="group" aria-label="Класс героя">${CLASS_ORDER.map(
      (id) =>
        h`<button type="button" class="class-tile" data-class="${id}" aria-pressed="${String(id === now)}"><b>${CLASSES[id] ?? id}</b>${id === own ? h`<small>из книги</small>` : ''}</button>`,
    )}</div>
    <p class="note-hint">Хиты, доспех, навыки, оружие и заклинания станут такими, как у этого класса; черты героя из книги останутся. Бои книга считала для героев, какими их написала. Игрок получит класс по QR-коду героя — покажите ему код заново.</p>
    <div class="slip-actions"><button type="button" class="paper-btn is-quiet" data-class="cancel">Отмена</button></div>
  </div>`.text;
  const close = () => {
    layer.remove();
    window.removeEventListener('keydown', onKey, true);
    if (target.isConnected) target.focus();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    close();
  };
  layer.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-class]');
    if (!button && event.target !== layer) return;
    const what = button?.dataset['class'] ?? 'cancel';
    if (what === 'cancel' || what === now) {
      close();
      return;
    }
    const before = chosenBuild(campaign.id, hero.key);
    chooseBuild(
      campaign.id,
      hero.key,
      what === own ? null : buildFor(what as Build['classId'], hero.description),
    );
    close();
    // The book opens again with the class, as it does after a name's change.
    if (chosenBuild(campaign.id, hero.key) !== before)
      window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
  window.addEventListener('keydown', onKey, true);
  dm.append(layer);
  layer.querySelector<HTMLElement>('.class-tile[aria-pressed="true"]')?.focus();
  return false;
}
