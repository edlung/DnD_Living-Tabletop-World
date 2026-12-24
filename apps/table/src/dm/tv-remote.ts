import type { Campaign } from '../data.ts';
import { h, icon, must, store } from '../html.ts';
import { current, sendFar, type PublicRoll, type TvState } from '../link.ts';
import { toldOwn } from '../own-code.ts';
import { relayAvailable, sendScreen } from '../remote/relay.ts';
import { tableRoom, withRoom } from '../remote/room.ts';
import { forRemote } from '../remote/screen.ts';
import { sliceOf } from '../story/slice.ts';
import { qr } from './atlas.ts';

/**
 * A TV on another device (offline Stage 1500, ADR 0092): a smart TV's browser, a second laptop or
 * a tablet by the TV opens the screen's address and follows the DM's book over the relay. The DM
 * turns it on in the TV's menu and gets the address as a QR code and in words; while it is on the
 * book sends each state and roll, and the state again every 15 seconds so a screen opened later
 * catches up. It needs the internet; the second window of this device does not.
 */
const AGAIN_MS = 15_000;
const keyOf = (campaign: string) => `tvfar:${campaign}`;

export const farOn = (campaign: string): boolean =>
  relayAvailable() && store.get<boolean>(keyOf(campaign), false);

/** The address a far screen opens: this site's TV of the book, with the table's room. */
export function farAddress(campaign: string): string {
  const page = location.href.split('#')[0] ?? '';
  return `${page}#${withRoom(`tv-${campaign}`, tableRoom(campaign))}`;
}

/** How many far screens heard the book's last word, or null when it did not get through. */
let screens: number | null = null;
export const farScreens = (): number | null => screens;

/** Sends while it is on; returns the function that stops it. `heard` hears each answer's count. */
export function bindFarTv(campaign: Campaign, heard: () => void = () => undefined): () => void {
  if (!farOn(campaign.id)) {
    sendFar(null);
    screens = null;
    return () => undefined;
  }
  const room = tableRoom(campaign.id);
  // A far screen keeps nothing of this table: it is told who sits at it.
  const company = {
    who: campaign.heroes.map((hero) => hero.key),
    names: Object.fromEntries(
      campaign.heroes
        .filter((hero) => !hero.own && hero.name !== hero.bookName)
        .map((hero) => [hero.key, hero.name]),
    ),
    own: toldOwn(campaign),
  };
  const post = (type: 'state' | 'roll', body: unknown) => {
    void sendScreen(room, { v: 1, campaign: campaign.id, type, body }).then((count) => {
      screens = count;
      heard();
    });
  };
  const state = (s: TvState | null) => {
    if (s?.campaign !== campaign.id) return;
    // A story of the master's own is told with what lies on the table: the screen has no book of it.
    const story = sliceOf(campaign, s.view);
    post('state', { ...forRemote(s), company, ...(story ? { story } : {}) });
  };
  sendFar((message) => {
    if (message.type === 'state') state(message.state);
    else if (message.roll.campaign === campaign.id) post('roll', message.roll satisfies PublicRoll);
  });
  state(current(campaign.id));
  const again = window.setInterval(() => {
    state(current(campaign.id));
  }, AGAIN_MS);
  return () => {
    window.clearInterval(again);
    sendFar(null);
  };
}

/**
 * The slip from the page of the table: what it is for, the switch, and — while on — the address as a QR
 * code and in words, with how many screens hear the book. `changed` binds the sending again.
 */
export function openFarTv(dm: HTMLElement, campaign: Campaign, changed: () => void): void {
  dm.querySelector('.far-tv')?.remove();
  const layer = document.createElement('div');
  layer.className = 'book-overlay note-editor far-tv';
  const paint = () => {
    const on = farOn(campaign.id);
    const address = farAddress(campaign.id);
    const count = farScreens();
    layer.innerHTML =
      h`<div class="book-slip" role="dialog" aria-modal="true" aria-labelledby="far-title">
      <header class="slip-top"><div><span class="eyebrow">Телевизор</span><h3 id="far-title">Телевизор на другом устройстве</h3></div>
        <button type="button" class="slip-x" data-far="close" aria-label="Закрыть">${icon('close')}</button></header>
      <p class="note-hint">Умный телевизор, второй ноутбук или планшет у телевизора открывает адрес ниже и показывает то же, что окно телевизора. Нужен интернет на обоих устройствах. Текст книги, сложности и числа хитов туда не уходят.</p>
      ${
        relayAvailable()
          ? on
            ? h`<div class="far-code">${qr(address, 'QR-код адреса телевизора')}<div><p class="far-address">${address}</p>
          <p class="note-hint" role="status">${count === null ? 'Ждём ответа…' : count === 0 ? 'Пока ни один экран не открыл этот адрес.' : `Экранов на связи: ${String(count)}.`}</p></div></div>`
            : h`<p class="note-hint">Сейчас выключено: книга ничего не отправляет.</p>`
          : h`<p class="note-hint">В приложении и без сайта этого нет: телевизор подключается к этому устройству кабелем или по воздуху.</p>`
      }
      <div class="slip-actions">
        <button type="button" class="paper-btn is-quiet" data-far="close">Закрыть</button>
        ${relayAvailable() ? h`<button type="button" class="paper-btn is-primary" data-far="toggle">${on ? 'Выключить' : 'Включить'}</button>` : ''}
      </div>
    </div>`.text;
  };
  const close = () => {
    layer.remove();
    window.removeEventListener('keydown', onKey, true);
    dm.querySelector<HTMLElement>('[data-act="g-far"]')?.focus();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    close();
  };
  layer.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-far]');
    if (!button && event.target !== layer) return;
    if (button?.dataset['far'] === 'toggle') {
      store.set(keyOf(campaign.id), !farOn(campaign.id));
      changed();
      paint();
      must<HTMLElement>(layer, '[data-far="toggle"]').focus();
      return;
    }
    close();
  });
  window.addEventListener('keydown', onKey, true);
  paint();
  dm.append(layer);
  must<HTMLElement>(layer, relayAvailable() ? '[data-far="toggle"]' : '[data-far="close"]').focus();
  // The count of screens comes with the book's next word: the slip's line follows it.
  const WORDS = (count: number | null): string =>
    count === null
      ? 'Связи с интернетом сейчас нет: экран подхватит картинку, когда она появится.'
      : count === 0
        ? 'Пока ни один экран не открыл этот адрес.'
        : `Экранов на связи: ${String(count)}.`;
  const follow = window.setInterval(() => {
    if (!layer.isConnected) {
      window.clearInterval(follow);
      return;
    }
    const status = layer.querySelector('[role="status"]');
    if (status) status.textContent = WORDS(farScreens());
  }, 1000);
}
