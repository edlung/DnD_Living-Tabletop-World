import { bring } from './card-steady.ts';
import { h, icon, store } from '../html.ts';
import { sendDiary, type DiaryAsk } from '../remote/diary-share.ts';
import { readAsk, askLabel, giftWords, type Ask, type Gift, type Rest } from '../remote/hand.ts';
import type { Kept } from './hero-state.ts';
import { COINS, gainCoins, writeFound } from './purse.ts';

/**
 * What the card does with a thing the DM hands its player and with a roll the DM asks for (offline
 * Stage 1570, ADR 0096). A found thing and coins go straight into «Найдено» and the purse; a note
 * and a handout are kept in «От мастера», a panel of the card, until the player throws them away.
 * A notice in the card's head says what came. A gift heard twice is taken once (the DM may send it
 * again to a phone that was away). An asked roll is a notice with «Бросить», which presses the
 * card's own button for that check — the card's advantage, conditions and numbers apply as ever.
 */
export interface HandHost {
  readonly root: HTMLElement;
  readonly campaign: string;
  readonly hero: string;
  readonly kept: () => Kept;
  readonly save: (next: Kept) => void;
  /** Draws again what the kept state shows. */
  readonly refresh: () => void;
  /** Takes damage the DM's fight dealt: the card's own arithmetic, told to the table's book. */
  readonly hurt: (amount: number) => void;
  readonly closeEdit: () => void;
  readonly hurtConfirmed: () => void;
}

interface Letter {
  readonly id: string;
  readonly at: number;
  readonly title: string;
  readonly text: string;
}

const MAX_LETTERS = 20;
const MAX_SEEN = 60;
const coinShort = (coin: string): string => COINS.find((c) => c.id === coin)?.short ?? coin;

// Resolve a request without inventing dice or sending the reason for a failed save.
type Outcome = { readonly id: string; readonly result: 'skipped' | 'autoFailed' };
const outcomes = (campaign: string, hero: string) => `askout:${campaign}:${hero}`;
export function noDice(
  campaign: string,
  hero: string,
  id: string,
  result: Outcome['result'],
): void {
  const key = outcomes(campaign, hero);
  const previous = store.get<Outcome[]>(key, []);
  if (!previous.some((row) => row.id === id))
    store.set(key, [...previous, { id, result }].slice(-32));
}
export function requestStatus(campaign: string, hero: string) {
  const done = store.get<Outcome[]>(outcomes(campaign, hero), []);
  const ids = (kind: Outcome['result']) =>
    done.filter((row) => row.result === kind).map((row) => row.id);
  const skipped = ids('skipped');
  const autoFailed = ids('autoFailed');
  return {
    asks: store.get<string[]>(`asked:${campaign}:${hero}`, []),
    ...(skipped.length ? { skipped } : {}),
    ...(autoFailed.length ? { autoFailed } : {}),
  };
}

export function bindHand(host: HandHost): {
  readonly gift: (gift: Gift) => void;
  readonly ask: (ask: Ask) => void;
  readonly diary: (ask: DiaryAsk) => void;
  readonly rest: (rest: Rest) => void;
  /** Another phone opened this hero too (offline Stage 1590). */
  readonly twice: () => void;
  /** The DM pressed «Понятно» on this card's call for a pause (playtest finding 4). */
  readonly seen: () => void;
  /** The DM ended the evening (playtest finding 14). */
  readonly over: (final?: boolean) => void;
  readonly started: () => void;
  readonly stop: () => void;
} {
  const { root, campaign, hero } = host;
  const seenKey = `gifts:${campaign}:${hero}`;
  const lettersKey = `fromdm:${campaign}:${hero}`;
  const head = root.querySelector<HTMLElement>('.player-head');
  const slot = root.querySelector<HTMLElement>('.from-dm-slot');
  const notice = document.createElement('div');
  notice.className = 'hand-notice';
  notice.setAttribute('role', 'status');
  notice.hidden = true;
  head?.append(notice);

  const letters = (): Letter[] => store.get<Letter[]>(lettersKey, []);
  const paintLetters = () => {
    if (!slot) return;
    const list = letters();
    slot.innerHTML = list.length
      ? h`<section class="panel from-dm" aria-label="От мастера"><h2>От мастера</h2>
          <ul>${list.map(
            (letter) =>
              h`<li><div><h3>${letter.title}</h3><p>${letter.text}</p></div>
              <button type="button" class="letter-drop" data-letter="${letter.id}" aria-label="Выбросить: ${letter.title}">${icon('close')}</button></li>`,
          )}</ul></section>`.text
      : '';
  };
  let ending = false;
  /** Word of a gift or of a rest that gave way to a call to roll. */
  let told: { of: string; words: string; called: Rest['rest'] | null } | null = null;
  const say = (text: string, buttons: readonly (readonly [string, string])[]) => {
    ending = false;
    delete notice.dataset['of'];
    notice.classList.toggle(
      'is-call',
      buttons.some(([act]) => act === 'roll'),
    );
    notice.hidden = false;
    notice.innerHTML =
      h`<p>${text}</p><div class="hand-notice-row">${buttons.map(([act, label], i) => h`<button type="button" class="${i === 0 ? 'is-main' : ''}" data-notice="${act}">${label}</button>`)}</div>`.text;
  };
  const queueKey = `askqueue:${campaign}:${hero}`;
  const historyKey = `asked:${campaign}:${hero}`;
  let queue = store
    .get<Ask[]>(queueKey, [])
    .map((x) => readAsk({ ...x }))
    .filter((x): x is Ask => x !== null);
  let asked: Ask | null = null;
  const showNext = () => {
    if (!notice.hidden) return;
    asked = queue[0] ?? null;
    if (!asked) return;
    say(
      `Мастер просит бросок: ${askLabel(asked).replace(/^Проверка: /, '')}.${queue.length > 1 ? ` В очереди ещё ${queue.length - 1}.` : ''}`,
      [
        ['roll', 'Бросить'],
        ['later', 'Пропустить'],
      ],
    );
  };
  showNext();
  let called: Rest['rest'] | null = null;
  let twiceAt = 0;
  let wanted: DiaryAsk | null = null;

  const onClick = (event: MouseEvent) => {
    const target = event.target as Element;
    const drop = target.closest<HTMLElement>('[data-letter]');
    if (drop) {
      store.set(
        lettersKey,
        letters().filter((letter) => letter.id !== drop.dataset['letter']),
      );
      paintLetters();
      return;
    }
    const pressed = target.closest<HTMLElement>('[data-notice]');
    if (!pressed) return;
    const act = pressed.dataset['notice'];
    notice.hidden = true;
    if (act === 'read' && slot) bring(slot);
    if (
      asked &&
      (act === 'roll' || act === 'later') &&
      pressed.parentElement?.querySelector('[data-notice="roll"]')
    ) {
      if (act === 'later') {
        noDice(campaign, hero, asked.id, 'skipped');
        host.hurtConfirmed();
      }
      queue = queue.slice(1);
      store.set(queueKey, queue);
    }
    ending = false;
    if (act === 'roll' && asked) {
      const label = askLabel(asked);
      const button = [...root.querySelectorAll<HTMLElement>('[data-p="roll"][data-label]')].find(
        (b) => b.dataset['label'] === label,
      );
      if (button) {
        button.dataset['askId'] = asked.id;
        try {
          button.click();
        } finally {
          delete button.dataset['askId'];
        }
      }
    }
    if (act === 'diary-send' && wanted) {
      void sendDiary(wanted, host.hero).then((ok) => {
        say(ok ? 'Дневник отправлен мастеру.' : 'Дневник не отправился: нет связи с сервером.', [
          ['ok', 'Понятно'],
        ]);
      });
    }
    if (act !== 'diary-send') wanted = null;
    if (act === 'rest' && called) {
      const button = root.querySelector<HTMLElement>(`[data-p="sheet"][data-sheet="${called}"]`);
      if (button) {
        button.dataset['dmRest'] = 'true';
        try {
          button.click();
        } finally {
          delete button.dataset['dmRest'];
        }
      }
    }
    asked = null;
    called = null;
    showNext();
    if (told !== null && !queue.length) {
      notice.innerHTML = told.words;
      notice.hidden = false;
      notice.dataset['of'] = told.of;
      ({ called } = told);
      told = null;
    }
  };
  root.addEventListener('click', onClick);
  paintLetters();

  return {
    gift: (gift) => {
      const seen = store.get<string[]>(seenKey, []);
      if (seen.includes(gift.id)) return;
      store.set(seenKey, [...seen, gift.id].slice(-MAX_SEEN));
      let kept = host.kept();
      if (gift.found) kept = writeFound(kept, gift.found.name, gift.found.note ?? '', gift.id);
      if (gift.coins) kept = gainCoins(kept, gift.coins.coin, gift.coins.n);
      if (kept !== host.kept()) {
        host.save(kept);
        host.refresh();
      }
      const now = Date.now();
      const fresh: Letter[] = [
        ...(gift.handout ? [{ id: `${gift.id}h`, at: now, ...gift.handout }] : []),
        ...(gift.note ? [{ id: `${gift.id}n`, at: now, title: 'Записка', text: gift.note }] : []),
      ];
      if (fresh.length) {
        store.set(lettersKey, [...fresh, ...letters()].slice(0, MAX_LETTERS));
        paintLetters();
      }
      say(
        `Мастер передал: ${giftWords(gift, coinShort)}.`,
        fresh.length
          ? [
              ['read', 'Прочитать'],
              ['ok', 'Понятно'],
            ]
          : [['ok', 'Понятно']],
      );
      notice.dataset['of'] = 'gift';
    },
    ask: (ask) => {
      const ids = store.get<string[]>(historyKey, []);
      if (ids.includes(ask.id) || queue.some((q) => q.id === ask.id)) return;
      if (queue.length >= 32) return;
      queue.push(ask);
      store.set(queueKey, queue);
      store.set(historyKey, [...ids, ask.id].slice(-32));
      host.hurtConfirmed();
      if (ending) {
        notice.hidden = true;
        ending = false;
      }
      if (asked && notice.querySelector('[data-notice="roll"]')) notice.hidden = true;
      // The table waits for the throw: a gift that is told of now is told of once more after it.
      const { of } = notice.dataset;
      if (!notice.hidden && (of === 'gift' || of === 'rest')) {
        told = { of, words: notice.innerHTML, called };
        notice.hidden = true;
      }
      showNext();
    },
    rest: (rest) => {
      // The DM calls it; the player rests on the card's own sheet (the dice, the features).
      called = rest.rest;
      say(`Мастер объявил ${rest.rest === 'long' ? 'долгий' : 'короткий'} отдых.`, [
        ['rest', 'Отдохнуть'],
        ['later', 'Позже'],
      ]);
      notice.dataset['of'] = 'rest';
    },
    diary: (ask) => {
      // The DM asks for this phone's diary (offline Stage 1750): only the player's press sends it.
      wanted = ask;
      say(
        'Мастер просит дневник этого телефона для разбора вечера: какие страницы открывались, что нажимали, где был сбой. То, что вы печатали, туда не попадает. Отправить?',
        [
          ['diary-send', 'Отправить'],
          ['later', 'Не надо'],
        ],
      );
    },
    twice: () => {
      // The book says it a few times; the card shows it once a minute at most.
      if (Date.now() - twiceAt < 60_000) return;
      twiceAt = Date.now();
      say(
        'Этого героя открыл ещё один телефон. Договоритесь, кто им играет: второй игрок берёт другого героя у мастера.',
        [['ok', 'Понятно']],
      );
    },
    seen: () => {
      const words = 'Мастер увидел просьбу о паузе.';
      // The sheet the call was made from may still be open: its own line says it too.
      const waiting = root.querySelector<HTMLElement>('.sheet-slot [data-pause-answer]');
      if (waiting) waiting.textContent = words;
      say(words, [['ok', 'Понятно']]);
    },
    started: () => {
      if (ending) {
        notice.hidden = true;
        ending = false;
        showNext();
      }
    },
    over: (final = false) => {
      // A roll the DM asked for stays on screen; anything else gives way to the evening's end.
      if (!notice.hidden && notice.querySelector('[data-notice="roll"]')) return;
      // A sheet left open (a rest that was over long ago) must not hide the goodbye; one with a
      // half-written word in it stays.
      const sheet = root.querySelector<HTMLElement>('.sheet-slot');
      if (sheet && !sheet.querySelector('input, textarea'))
        sheet.querySelector<HTMLElement>('[data-p="sheet-close"]')?.click();
      say(
        final
          ? 'История рассказана — спасибо за игру! Герой, его вещи, записи и летопись останутся на этом телефоне на память.'
          : 'Вечер окончен — спасибо за игру! Герой, его вещи и записи сохранены на этом телефоне: в следующий раз откройте тот же лист.',
        [['ok', 'Понятно']],
      );
      ending = true;
    },
    stop: () => {
      root.removeEventListener('click', onClick);
      notice.remove();
    },
  };
}
