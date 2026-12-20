import type { Campaign } from '../data.ts';
import { giveName, givenName, NAME_MAX } from '../hero-names.ts';
import { h, icon, must } from '../html.ts';
import { bookName } from '../party.ts';

/**
 * A hero's name on its page in the DM's book (offline Stage 1490, ADR 0091): the pen beside the
 * name opens a slip to type the name the player wants; «Вернуть имя из книги» takes it off. The
 * book opens again with the name everywhere — the page, the fight, the TV, the QR code — and tells
 * the players' phones.
 */
export function nameAction(campaign: Campaign, act: string, target: HTMLElement): boolean {
  if (act !== 'hero-rename') return false;
  const hero = campaign.heroes.find((x) => x.key === target.dataset['hero']);
  const dm = target.closest<HTMLElement>('.dm');
  if (!hero || !dm) return false;
  dm.querySelector('.name-editor')?.remove();
  const own = bookName(campaign, hero.key);
  const layer = document.createElement('div');
  layer.className = 'book-overlay note-editor name-editor';
  layer.innerHTML =
    h`<div class="book-slip" role="dialog" aria-modal="true" aria-labelledby="name-title">
    <header class="slip-top"><div><span class="eyebrow">В книге: ${own}</span><h3 id="name-title">Имя героя</h3></div>
      <button type="button" class="slip-x" data-name="cancel" aria-label="Закрыть">${icon('close')}</button></header>
    <label class="note-field"><span class="sr-only">Имя героя</span><input type="text" maxlength="${NAME_MAX}" value="${hero.name}" autocomplete="off" enterkeyhint="done" /></label>
    <p class="note-hint">Имя увидят стол на телевизоре и игрок на своей карточке: телефон получит его сам, если на связи, или по QR-коду героя.</p>
    <div class="slip-actions">
      ${givenName(campaign.id, hero.key) ? h`<button type="button" class="paper-btn is-quiet" data-name="own">Вернуть имя из книги</button>` : ''}
      <button type="button" class="paper-btn is-quiet" data-name="cancel">Отмена</button>
      <button type="button" class="paper-btn is-primary" data-name="save">Сохранить</button>
    </div>
  </div>`.text;
  const field = must<HTMLInputElement>(layer, 'input');
  const close = () => {
    layer.remove();
    window.removeEventListener('keydown', onKey, true);
    if (target.isConnected) target.focus();
  };
  const settle = (name: string) => {
    const before = givenName(campaign.id, hero.key);
    giveName(campaign.id, hero.key, name, own);
    close();
    // The book opens again with the name, as it does after a level's change.
    if (givenName(campaign.id, hero.key) !== before)
      window.dispatchEvent(new HashChangeEvent('hashchange'));
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      settle(field.value);
    }
  };
  layer.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-name]');
    if (!button && event.target !== layer) return;
    const what = button?.dataset['name'] ?? 'cancel';
    if (what === 'save') settle(field.value);
    else if (what === 'own') settle('');
    else close();
  });
  window.addEventListener('keydown', onKey, true);
  dm.append(layer);
  field.focus();
  field.select();
  return false;
}
