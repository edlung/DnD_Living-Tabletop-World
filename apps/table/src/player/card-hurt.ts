import { hits } from '../words.ts';
import { h, store } from '../html.ts';
import type { HurtReceipt } from '../remote/status.ts';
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
const receiptKey = (campaign: string, hero: string) => `hurt-receipts:${campaign}:${hero}`;
export const hurtReceipts = (campaign: string, hero: string): HurtReceipt[] =>
  store.get<HurtReceipt[]>(receiptKey(campaign, hero), []);

export function pendingDamage(campaign: string, hero: string): string[] {
  return store
    .get<Hurt[]>(`hurtqueue:${campaign}:${hero}`, [])
    .slice(0, 32)
    .map((h) => h.id);
}

export function bindHurt(host: HandHost): {
  readonly withdraw: (ids: readonly string[]) => void;
  readonly heard: (hurt: Hurt) => void;
  readonly finishEdit: (lost?: number) => void;
  readonly stop: () => void;
} {
  const { root, campaign, hero } = host;
  const seenKey = `hurts:${campaign}:${hero}`;
  const notice = document.createElement('div');
  notice.className = 'hurt-notice';
  notice.setAttribute('role', 'alert');
  notice.hidden = true;
  root.querySelector<HTMLElement>('.player-head')?.append(notice);
  const queueKey = `hurtqueue:${campaign}:${hero}`;
  let waiting = store.get<Hurt[]>(queueKey, []);
  let editing = false;
  const finish = (lost: number) => {
    const first = waiting[0];
    if (first) {
      const receipts = hurtReceipts(campaign, hero).filter((r) => r.id !== first.id);
      store.set(receiptKey(campaign, hero), [...receipts, { id: first.id, lost }].slice(-32));
      host.hurtConfirmed();
    }
    waiting = waiting.slice(1);
    store.set(queueKey, waiting);
  };

  const paint = () => {
    const [first, ...rest] = waiting;
    notice.hidden = !first || editing;
    if (!first) {
      notice.innerHTML = '';
      return;
    }
    const more = rest.length ? ` Потом ещё: ${String(rest.length)}.` : '';
    notice.innerHTML =
      h`<p><b>−${hits(first.amount)}</b> — ${first.by ? `попадание: ${first.by}` : 'урон от мастера'}.${more}</p>
      <div class="hand-notice-row"><button type="button" class="is-main" data-hurt="take">Принять −${first.amount}</button><button type="button" data-hurt="other">Другое число</button><button type="button" data-hurt="skip">Пропустить</button></div>`.text;
  };
  const onClick = (event: MouseEvent) => {
    const act = (event.target as Element).closest<HTMLElement>('[data-hurt]')?.dataset['hurt'];
    const first = waiting[0];
    if (!act || !first) return;
    if (act === 'other') {
      editing = true;
      root.querySelector<HTMLElement>('[data-p="sheet"][data-sheet="hp"]')?.click();
    } else {
      const hp = host.kept().hp;
      if (act === 'take') host.hurt(first.amount);
      finish(hp - host.kept().hp);
    }
    paint();
  };
  notice.addEventListener('click', onClick);
  paint();

  return {
    heard: (hurt) => {
      const seen = store.get<string[]>(seenKey, []);
      if (seen.includes(hurt.id)) return;
      store.set(seenKey, [...seen, hurt.id].slice(-MAX_SEEN));
      waiting = [...waiting, hurt];
      store.set(queueKey, waiting);
      paint();
    },
    withdraw: (ids) => {
      const removed = new Set(ids);
      const seen = store.get<string[]>(seenKey, []);
      store.set(seenKey, [...new Set([...seen, ...ids])].slice(-MAX_SEEN));
      const close = editing && removed.has(waiting[0]?.id ?? '');
      waiting = waiting.filter((h) => !removed.has(h.id));
      store.set(queueKey, waiting);
      if (close) {
        editing = false;
        host.closeEdit();
      }
      paint();
    },
    finishEdit: (lost) => {
      if (!editing) return;
      editing = false;
      if (lost !== undefined) finish(lost);
      paint();
    },
    stop: () => {
      notice.removeEventListener('click', onClick);
      notice.remove();
    },
  };
}
