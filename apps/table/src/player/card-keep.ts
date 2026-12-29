import { h, icon, store } from '../html.ts';
import { keeping } from '../keep.ts';
import { copyFor, type RemoteKept } from '../remote/kept.ts';
import { missedWords } from '../remote/missed.ts';
import { sendKept } from '../remote/relay.ts';
import { drawAnew } from '../redraw.ts';
import { joinedRoom } from '../remote/room.ts';
import type { Kept } from './hero-state.ts';

/**
 * The card's side of the hero's copy in the table's book (offline Stage 1440, ADR 0088). A moment
 * after the player changes the hero the card sends its state to the book; a card with nothing asks,
 * and takes the book's copy when it is newer than its own. The card says where the hero is kept —
 * a line at its foot — and in Safari on an iPhone or iPad, which clears a site after seven days
 * without a visit, a note under the header says what brings the hero back.
 */
interface Hooks {
  readonly root: HTMLElement;
  readonly campaign: string;
  readonly hero: string;
  /** The level the card stands at, and where it is kept. */
  readonly level: number;
  readonly levelKey: string;
  readonly stateKey: string;
  /** The state as a card untouched by its player keeps it. */
  readonly untouched: Kept;
  /** What this phone had kept before the card opened, if anything. */
  readonly had: Kept | null;
  readonly kept: () => Kept;
  /** The book's state in place of the card's own, before the card is drawn with it. */
  readonly adopt: (next: Kept) => void;
}

export interface Keep {
  /** The card saved its state: sent to the book soon, if the player's part of it changed. */
  readonly changed: () => void;
  /** The player changed what the state does not hold (the level): the card's word is newer now. */
  readonly touch: () => void;
  /** The phone reaches the book: what the book has not heard yet goes now. */
  readonly linked: () => void;
  /** The book's copy came: taken when it is newer than this phone's. */
  readonly restore: (heard: RemoteKept) => void;
  readonly stop: () => void;
}

/** What to say once on a card drawn again (the book gave the hero back, the DM changed the level). */
const next = new Map<string, string>();

/** A line for the card of `stateKey` when it is drawn again; the newest replaces an older one. */
export function sayNext(stateKey: string, text: string): void {
  next.set(stateKey, text);
}

const NOTE_SEEN = 'meta:keep-note';

/**
 * Said once more this long after it was heard. The relay counts the book's line, and a book being
 * drawn anew closes one line and opens another: a word that comes between the two is counted and
 * lost. The book takes the same word twice as one (`judge`).
 */
const AGAIN_MS = 4_000;

export function bindKeep(o: Hooks): Keep {
  const atKey = `heroat:${o.campaign}:${o.hero}`;
  let at = store.get<number>(atKey, 0);
  // A card kept before this stage has a state and no time: it is the player's, not «nothing».
  if (at === 0 && o.had && JSON.stringify(o.had) !== JSON.stringify(o.untouched)) {
    at = 1;
    store.set(atKey, at);
  }
  const signature = () => JSON.stringify(copyFor(o.kept()));
  let last = signature();
  /** What the book last heard: the time and the state together. */
  let told: string | null = null;
  /** What it was told a second time as well. */
  let sure: string | null = null;
  let sentAt = 0;
  let stopped = false;
  let timer = 0;
  const missed = missedWords();
  const line = o.root.querySelector<HTMLElement>('.keep-line');
  const note = o.root.querySelector<HTMLElement>('.keep-note');

  const paint = () => {
    if (!line) return;
    line.textContent = !joinedRoom(o.campaign)
      ? 'Герой хранится только на этом устройстве.'
      : told === `${String(at)}:${last}`
        ? 'Копия героя хранится в книге мастера.'
        : 'Книга мастера ещё не получила копию: герой хранится только на этом устройстве.';
  };
  const say = (text: string, seen?: string) => {
    if (!note) return;
    note.innerHTML =
      h`<p>${text}</p><button type="button" class="tool icon-only" data-keep-close aria-label="Закрыть">${icon('close')}</button>`.text;
    note.hidden = false;
    note.onclick = (event) => {
      if (!(event.target as Element).closest('[data-keep-close]')) return;
      note.hidden = true;
      if (seen) store.set(seen, true);
    };
  };

  const tell = () => {
    const room = joinedRoom(o.campaign);
    if (!room || document.visibilityState === 'hidden') return;
    const sent = `${String(at)}:${last}`;
    sentAt = Date.now();
    void sendKept(room, {
      v: 1,
      campaign: o.campaign,
      hero: o.hero,
      level: o.level,
      at,
      state: at === 0 ? null : copyFor(o.kept()),
    }).then((count) => {
      if (stopped) return;
      // The hero may have changed since: then the newer word is on its way already.
      const newest = sent === `${String(at)}:${last}`;
      if (count !== null && count > 0) {
        missed.over();
        if (told === sent) sure = sent;
        else {
          told = sent;
          if (newest) soon(AGAIN_MS);
        }
      } else if (newest && sure !== sent) {
        const wait = missed.next();
        if (wait !== null) soon(wait);
      }
      paint();
    });
  };
  const soon = (ms: number) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(tell, ms);
  };

  const news = next.get(o.stateKey);
  if (news) {
    next.delete(o.stateKey);
    say(news);
  } else if (!store.get<boolean>(NOTE_SEEN, false)) {
    void keeping().then((state) => {
      if (state !== 'home-screen') return;
      say(
        joinedRoom(o.campaign)
          ? 'Safari стирает данные сайта, если не заходить на него 7 дней. Копию героя хранит книга мастера: откройте героя по её QR-коду — хиты, деньги и находки вернутся.'
          : 'Safari стирает данные сайта, если не заходить на него 7 дней. Связи с книгой мастера нет: перед долгим перерывом запишите хиты, деньги и находки или попросите мастера напечатать лист героя.',
        NOTE_SEEN,
      );
    });
  }
  paint();
  soon(1500);

  return {
    changed: () => {
      const now = signature();
      if (now === last) return;
      last = now;
      // Never back: a phone whose clock is behind still makes its change the newest.
      at = Math.max(Date.now(), at + 1);
      store.set(atKey, at);
      paint();
      missed.over();
      soon(2000);
    },
    touch: () => {
      at = Math.max(Date.now(), at + 1);
      store.set(atKey, at);
    },
    linked: () => {
      const now = `${String(at)}:${last}`;
      // The second word waits for its own time; a phone that was asleep then says it here.
      if (told !== now || (sure !== now && Date.now() - sentAt > AGAIN_MS + 1_000)) soon(300);
    },
    restore: (heard) => {
      if (!heard.state || heard.at <= at) return;
      const mine = o.kept();
      o.adopt({ ...heard.state, ...(mine.fromDm ? { fromDm: mine.fromDm } : {}) });
      // The card may stand as it is a while yet (`drawAnew`): what it changes follows from here.
      at = heard.at;
      last = signature();
      store.set(atKey, at);
      if (heard.level > o.level) store.set(o.levelKey, heard.level);
      // Only the words about the hero are new: nothing was lost and nothing is given back.
      const told = heard.state;
      const same = (['hp', 'coins', 'found', 'slots'] as const).every(
        (part) => JSON.stringify(mine[part] ?? null) === JSON.stringify(told[part] ?? null),
      );
      if (!same)
        sayNext(
          o.stateKey,
          'Книга мастера вернула героя: хиты, деньги и находки — как в прошлый раз.',
        );
      // The card is drawn again with what came back, as after a level's change.
      drawAnew();
    },
    stop: () => {
      stopped = true;
      window.clearTimeout(timer);
    },
  };
}
