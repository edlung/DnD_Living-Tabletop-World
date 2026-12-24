import type { Campaign, Hero } from '../../data.ts';
import { h, must } from '../../html.ts';
import { atTable } from '../../party.ts';
import { mountPlayer } from '../../player/card.ts';
import { classLine } from '../../player/subclass.ts';
import { lookOf } from '../look.ts';
import { growNote, markMore, watchScroll } from '../view.ts';
import { arched } from '../kit.ts';
import { bindField } from './field.ts';
import { phoneSheet } from './sheet.ts';
import { bindWelcome } from './welcome.ts';

/** The hero's phone: the card's workings (`../../player/card.ts`) under the book's own sheet. */
let page = 'deeds';

export function mountPhone(
  host: HTMLElement,
  campaign: Campaign,
  hero: Hero,
  level = 0,
): () => void {
  const leave = mountPlayer(host, campaign, hero, level, phoneSheet);
  const root = must<HTMLElement>(host, '.player');
  const now = must<HTMLElement>(root, '.hp-now');
  const vial = must<HTMLElement>(root, '.vial');
  const max = Number(/\d+/.exec(must(root, '.hp-note').textContent)?.[0] ?? 1);
  // The blood stands as high as life does.
  const fill = () => {
    const share = Math.max(0, Math.min(1, Number(now.textContent) / (max || 1)));
    vial.style.setProperty('--k', share.toFixed(3));
    vial.classList.toggle('low', share <= 1 / 3);
  };
  fill();
  const watch = new MutationObserver(fill);
  watch.observe(now, { childList: true, characterData: true, subtree: true });

  const open = (to: string) => {
    page = to;
    root.dataset['open'] = to;
    for (const tab of root.querySelectorAll<HTMLElement>('[data-page]')) {
      const on = tab.dataset['page'] === to;
      tab.classList.toggle('on', on);
      tab.setAttribute('aria-pressed', String(on));
    }
    for (const part of root.querySelectorAll<HTMLElement>('.p-page'))
      part.hidden = part.dataset['of'] !== to;
    must<HTMLElement>(root, '.sheet').scrollTop = 0;
    for (const field of root.querySelectorAll('textarea')) growNote(field);
    markMore(root);
  };
  // A part the card's workings bring into view may lie on another page.
  root.addEventListener('ltw-bring', (event) => {
    const of = (event.target as Element).closest<HTMLElement>('.p-page')?.dataset['of'];
    if (of && of !== page) open(of);
  });
  root.addEventListener('click', (event) => {
    const at = event.target as Element;
    const tab = at.closest<HTMLElement>('[data-page]');
    const to = tab?.dataset['page'] ?? at.closest<HTMLElement>('[data-to]')?.dataset['to'];
    if (to) open(to);
  });
  // What the player writes is seen whole.
  root.addEventListener('input', (event) => {
    if (event.target instanceof HTMLTextAreaElement) growNote(event.target);
  });
  watchScroll(root);
  open(page === 'field' ? 'deeds' : page);
  const leaveField = bindField(root, campaign, hero, open);
  const leaveWelcome = bindWelcome(root);
  const sized = new ResizeObserver(() => {
    markMore(root);
  });
  sized.observe(root);
  return () => {
    watch.disconnect();
    sized.disconnect();
    leaveField();
    leaveWelcome();
    leave();
  };
}

/** Who sits down: the heroes of the table, a portrait each. */
export function mountChoice(host: HTMLElement, book: Campaign): () => void {
  const campaign = atTable(book);
  const look = lookOf(campaign);
  host.innerHTML =
    h`<div class="player choose"><header><h1>Кто вы в этой истории?</h1><p>${campaign.title}</p></header>
    <ul class="scroll">${campaign.heroes.map(
      (hero) =>
        h`<li><a href="#player-${campaign.id}-${hero.key}">${arched(look, look.portrait(hero.key))}<b>${hero.name}</b><span>${classLine(hero.sheet).replace(' · ', '. ')}</span></a></li>`,
    )}</ul></div>`.text;
  watchScroll(host);
  const sized = new ResizeObserver(() => {
    markMore(host);
  });
  sized.observe(must(host, 'ul'));
  return () => {
    sized.disconnect();
    host.innerHTML = '';
  };
}
