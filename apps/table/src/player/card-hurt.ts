import { hits } from '../words.ts';
import { h, store } from '../html.ts';
import type { Hurt } from '../remote/hand.ts';
import type { HandHost } from './card-hand.ts';

/**
 * Damage the DM's fight dealt this hero (playtest 2026-12-09, finding 3): its own notice in the
 * card's head, apart from the DM's other words so that a gift or an asked roll never hides it.
 * «Принять» takes it by the card's own arithmetic (temporary hit points first); «Другое число»
 * opens the hit points' sheet for a resistance or a mistake. Several wait in a row; a word heard
 * twice is offered once.
 */
const MAX_SEEN = 60;

export function bindHurt(host: HandHost): {
  readonly heard: (hurt: Hurt) => void;
  readonly stop: () => void;
} {
  const { root, campaign, hero } = host;
  const seenKey = `hurts:${campaign}:${hero}`;
  const notice = document.createElement('div');
  notice.className = 'hurt-notice';
  notice.setAttribute('role', 'alert');
  notice.hidden = true;
  root.querySelector<HTMLElement>('.player-head')?.append(notice);
  let waiting: Hurt[] = [];

  const paint = () => {
    const [first, ...rest] = waiting;
    notice.hidden = !first;
    if (!first) {
      notice.innerHTML = '';
      return;
    }
    const more = rest.length ? ` Потом ещё: ${String(rest.length)}.` : '';
    notice.innerHTML =
      h`<p><b>−${hits(first.amount)}</b> — ${first.by ? `попадание: ${first.by}` : 'урон от мастера'}.${more}</p>
      <div class="hand-notice-row"><button type="button" class="is-main" data-hurt="take">Принять −${first.amount}</button><button type="button" data-hurt="other">Другое число</button></div>`.text;
  };
  const onClick = (event: MouseEvent) => {
    const act = (event.target as Element).closest<HTMLElement>('[data-hurt]')?.dataset['hurt'];
    const first = waiting[0];
    if (!act || !first) return;
    waiting = waiting.slice(1);
    paint();
    if (act === 'take') host.hurt(first.amount);
    else root.querySelector<HTMLElement>('[data-p="sheet"][data-sheet="hp"]')?.click();
  };
  notice.addEventListener('click', onClick);

  return {
    heard: (hurt) => {
      const seen = store.get<string[]>(seenKey, []);
      if (seen.includes(hurt.id)) return;
      store.set(seenKey, [...seen, hurt.id].slice(-MAX_SEEN));
      waiting = [...waiting, hurt];
      paint();
    },
    stop: () => {
      notice.removeEventListener('click', onClick);
      notice.remove();
    },
  };
}
