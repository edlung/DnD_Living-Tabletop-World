import { must } from '../html.ts';
import type { RemoteRoll } from '../remote/message.ts';
import type { RemoteStatus } from '../remote/status.ts';
import { sendRoll, sendStatus } from '../remote/relay.ts';
import { joinedRoom, sendsToTv } from '../remote/room.ts';

/** A linked card keeps its table informed and reports whether the DM can hear it. */
export function bindCardLink(
  root: HTMLElement,
  campaign: string,
  status: () => RemoteStatus,
  linked: () => void,
) {
  // The hero's hit points and death saves to the table's book (ADR 0078): a moment after the last
  // change (ten presses of «−1» are one message: the whole table shares one address and the relay
  // counts posts by it) and every 30 seconds while the card is open, so a book opened later hears
  // them too.
  let pending = 0;
  const tellSoon = () => {
    window.clearTimeout(pending);
    pending = window.setTimeout(tellStatus, 700);
  };
  // The table's link (offline Stage 1350): each answer of the relay, a roll's or a status's, says
  // whether this phone reaches the table's book; the line under the header keeps saying it while it
  // does not, and the dot on «На ТВ» shows it at a glance. Without a link it checks again sooner.
  const heard = must<HTMLElement>(root, '.tv-heard');
  let link: 'ok' | 'closed' | 'down' | null = null;
  let retry = 0;
  // Answers can come back out of order (a slow one after a later one): only the answer to the
  // newest question says the state.
  let asked = 0;
  let newest = 0;
  const ask = () => (asked += 1);
  const paintLink = () => {
    if (!joinedRoom(campaign)) return;
    root.dataset['link'] = link ?? '';
    heard.textContent =
      link === 'down'
        ? 'Нет связи со столом: называйте результаты вслух'
        : link === 'closed'
          ? 'Книга мастера сейчас закрыта: называйте результаты вслух'
          : sendsToTv(campaign)
            ? ''
            : 'Броски только на этом телефоне';
    heard.dataset['state'] = link === 'ok' ? 'heard' : 'missed';
  };
  const answered = (n: number, count: number | null) => {
    if (!active || n < newest) return;
    newest = n;
    link = count === null ? 'down' : count === 0 ? 'closed' : 'ok';
    paintLink();
    if (link === 'ok') linked();
    window.clearTimeout(retry);
    if (link !== 'ok') retry = window.setTimeout(tellStatus, 10_000);
  };
  let sending: Promise<void> = Promise.resolve();
  let active = true;
  const tellStatus = () => {
    const room = joinedRoom(campaign);
    if (!room || document.visibilityState === 'hidden') return;
    const n = ask();
    window.clearTimeout(pending);
    pending = 0;
    sending = sendStatus(room, status()).then((count) => {
      answered(n, count);
    });
  };
  const beat = window.setInterval(tellStatus, 30_000);
  const onVisible = () => {
    tellStatus();
  };
  const onOffline = () => {
    answered(ask(), null);
  };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onVisible);
  window.addEventListener('offline', onOffline);
  // A roll for the TV goes to the table's room; the line under the header says what became of it.
  const tellTable = (message: RemoteRoll) => {
    const room = joinedRoom(campaign);
    if (!room || !sendsToTv(campaign)) return;
    // The book must hear the heal before an attack made immediately after it.
    if (message.combat && pending) tellStatus();
    const ready = message.combat ? sending : Promise.resolve();
    void ready.then(async () => {
      if (!active) return;
      const n = ask();
      answered(n, await sendRoll(room, message));
    });
  };
  return {
    tellSoon,
    tellStatus,
    tellTable,
    paintLink,
    stop: () => {
      active = false;
      window.clearInterval(beat);
      window.clearTimeout(pending);
      window.clearTimeout(retry);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
      window.removeEventListener('offline', onOffline);
    },
  };
}
