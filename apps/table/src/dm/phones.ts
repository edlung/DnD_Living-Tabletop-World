import type { Campaign } from '../data.ts';
import { h, must, raw, type Html } from '../html.ts';
import { newId } from '../remote/hand.ts';
import { relayAvailable, sendTell } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { note } from '../diary/diary.ts';

/**
 * The players' phones in the DM's book (offline Stage 1350): a badge on the TV's miniature with how
 * many heroes' cards were heard in the last minute and a half (a card says its hit points every 30
 * seconds), red while the book has no link to the relay, and the same in words in the miniature's
 * menu. A link lost after it was there, and found again, is said once in a toast. Only the web
 * version has the relay (ADR 0077); the native apps show nothing.
 */
const FRESH_MS = 75_000;
const LOST_AFTER_MS = 5_000;
const TWICE_TIMES = 4;
const TWICE_EVERY_MS = 4_000;

/**
 * Which devices spoke for a hero lately (offline Stage 1590): a card's status says its device, so
 * the Heroes page shows whose phone is there, and two phones on one hero are told apart.
 */
const seats = new Map<string, Map<string, number>>();

/** How many devices hold the hero now: 0, 1, or 2 for «more than one». */
export function seatOf(campaign: string, hero: string, now: number = Date.now()): 0 | 1 | 2 {
  const devices = seats.get(`${campaign}:${hero}`);
  const fresh = devices ? [...devices.values()].filter((at) => now - at < FRESH_MS).length : 0;
  return fresh > 1 ? 2 : fresh === 1 ? 1 : 0;
}

const SEAT_WORDS: readonly string[] = [
  'Телефон игрока не на связи',
  'Телефон игрока на связи',
  'Героя открыли два телефона',
];

/** The line on a hero's page; `bindPhones` keeps it fresh. Nothing where there is no relay. */
export function seatLine(campaign: string, hero: string): Html {
  if (!relayAvailable()) return raw('');
  const seat = seatOf(campaign, hero);
  return h`<p class="hero-seat" data-seat="${seat}" data-hero="${hero}">${SEAT_WORDS[seat] ?? ''}</p>`;
}

export interface Phones {
  readonly link: (up: boolean) => void;
  readonly heard: (hero: string, device?: string | null) => void;
  /** Someone at the table asks for a pause (offline Stage 1360): a notice until the DM answers it. */
  readonly pause: () => void;
  readonly stop: () => void;
}

/**
 * The call for a pause in the book: a notice at the top of the book, above every slip and the
 * fight's sheet, that stays until the DM presses «Понятно», never on the TV and without a name
 * (ADR 0080).
 */
function pauseNotice(
  root: HTMLElement,
  seen: () => void,
): { readonly show: () => void; readonly stop: () => void } {
  let notice: HTMLElement | null = null;
  const show = () => {
    const at = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    if (!notice) {
      notice = document.createElement('div');
      notice.className = 'pause-call';
      notice.setAttribute('role', 'alert');
      root.append(notice);
    }
    notice.innerHTML =
      h`<div><b>Кто-то за столом просит паузу</b><span>${at}. Имя не передаётся: спросите стол, нужен ли перерыв или смена сцены.</span></div>
      <button type="button" class="paper-btn is-primary">Понятно</button>`.text;
    const ok = must<HTMLButtonElement>(notice, 'button');
    ok.addEventListener('click', () => {
      notice?.remove();
      notice = null;
      delete root.dataset['pause'];
      seen();
    });
    // A mark on the TV's miniature too, for a DM who looks there first.
    root.dataset['pause'] = 'asked';
    ok.focus({ preventScroll: true });
  };
  return {
    show,
    stop: () => {
      notice?.remove();
      delete root.dataset['pause'];
    },
  };
}

export function bindPhones(
  root: HTMLElement,
  campaign: Campaign,
  toast: (text: string) => void,
): Phones {
  // «Понятно» is told to the cards without a name: the one that asked says «Мастер увидел»
  // (playtest 2026-12-09, finding 4).
  const calls = pauseNotice(root, () => {
    if (!relayAvailable()) return;
    const body = { id: newId() };
    void sendTell(tableRoom(campaign.id), {
      v: 1,
      campaign: campaign.id,
      kind: 'paused',
      to: null,
      body,
    });
  });
  if (!relayAvailable())
    return { link: () => undefined, heard: () => undefined, pause: calls.show, stop: calls.stop };
  const badge = must<HTMLElement>(root, '.monitor-phones');
  const count = must<HTMLElement>(badge, 'b');
  const help = must<HTMLElement>(root, '.monitor-phones-help');
  const heroes = new Set(campaign.heroes.map((hero) => hero.key));
  const seen = new Map<string, number>();
  const doubled = new Map<string, { readonly times: number; readonly at: number }>();
  let up: boolean | null = null;
  let everUp = false;
  let lost = 0;

  const paint = () => {
    const now = Date.now();
    const n = [...seen].filter(([hero, at]) => heroes.has(hero) && now - at < FRESH_MS).length;
    const state = up === false ? 'down' : n > 0 ? 'ok' : 'quiet';
    const words =
      state === 'down'
        ? 'Нет связи с телефонами игроков: их броски и хиты не придут — пусть называют их вслух.'
        : state === 'ok'
          ? `Телефоны на связи: слышно героев — ${String(n)} из ${String(heroes.size)}.`
          : 'Связь с телефонами есть, но карточки героев пока молчат. Игрок открывает свою по QR-коду со страницы «Герои».';
    badge.hidden = false;
    badge.dataset['state'] = state;
    count.textContent = state === 'down' ? '!' : String(n);
    badge.title = words;
    badge.setAttribute('aria-label', words);
    help.hidden = false;
    help.textContent = words;
    // The Heroes page's lines, and two phones on one hero said once to the DM and to both cards.
    for (const line of root.querySelectorAll<HTMLElement>('.hero-seat[data-hero]')) {
      const seat = seatOf(campaign.id, line.dataset['hero'] ?? '', now);
      line.dataset['seat'] = String(seat);
      line.textContent = SEAT_WORDS[seat] ?? '';
    }
    for (const hero of campaign.heroes) {
      const told = doubled.get(hero.key);
      if (seatOf(campaign.id, hero.key, now) !== 2) {
        doubled.delete(hero.key);
        continue;
      }
      if (!told)
        toast(`Героя «${hero.name}» открыли два телефона: пусть договорятся, кто им играет.`);
      // Said to the cards a few times: the phone that just opened is not listening yet.
      if (told && (told.times >= TWICE_TIMES || now - told.at < TWICE_EVERY_MS)) continue;
      doubled.set(hero.key, { times: (told?.times ?? 0) + 1, at: now });
      void sendTell(tableRoom(campaign.id), {
        v: 1,
        campaign: campaign.id,
        kind: 'twice',
        to: hero.key,
        body: { id: newId() },
      });
    }
  };
  const timer = window.setInterval(paint, 5_000);
  paint();
  return {
    link: (isUp) => {
      if (isUp) {
        window.clearTimeout(lost);
        lost = 0;
        if (up === false && everUp) toast('Связь с телефонами игроков снова есть.');
        if (up !== true) note('link', 'связь с телефонами есть');
        up = true;
        everUp = true;
        paint();
        return;
      }
      if (lost || up === false) return;
      // The browser reconnects by itself after a short drop: only a drop that lasts is said.
      lost = window.setTimeout(() => {
        lost = 0;
        if (everUp)
          toast('Связь с телефонами игроков пропала: пусть называют броски и хиты вслух.');
        up = false;
        note('link', 'связь с телефонами прервалась');
        paint();
      }, LOST_AFTER_MS);
    },
    heard: (hero, device) => {
      const now = Date.now();
      seen.set(hero, now);
      const key = `${campaign.id}:${hero}`;
      const devices = seats.get(key) ?? new Map<string, number>();
      devices.set(device ?? '', now);
      seats.set(key, devices);
      paint();
    },
    pause: calls.show,
    stop: () => {
      window.clearInterval(timer);
      window.clearTimeout(lost);
      calls.stop();
    },
  };
}
