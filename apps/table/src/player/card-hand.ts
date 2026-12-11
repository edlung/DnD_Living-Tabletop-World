import { h, icon, store } from '../html.ts';
import { sendDiary, type DiaryAsk } from '../remote/diary-share.ts';
import { askLabel, giftWords, type Ask, type Gift, type Rest } from '../remote/hand.ts';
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
  readonly over: () => void;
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
  const say = (text: string, buttons: readonly (readonly [string, string])[]) => {
    notice.hidden = false;
    notice.innerHTML =
      h`<p>${text}</p><div class="hand-notice-row">${buttons.map(([act, label], i) => h`<button type="button" class="${i === 0 ? 'is-main' : ''}" data-notice="${act}">${label}</button>`)}</div>`.text;
  };
  let asked: Ask | null = null;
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
    if (act === 'read') slot?.scrollIntoView({ block: 'start' });
    if (act === 'roll' && asked) {
      const label = askLabel(asked);
      const button = [...root.querySelectorAll<HTMLElement>('[data-p="roll"][data-label]')].find(
        (b) => b.dataset['label'] === label,
      );
      button?.click();
    }
    if (act === 'diary-send' && wanted) {
      void sendDiary(wanted, host.hero).then((ok) => {
        say(ok ? 'Дневник отправлен мастеру.' : 'Дневник не отправился: нет связи с сервером.', [
          ['ok', 'Понятно'],
        ]);
      });
    }
    if (act !== 'diary-send') wanted = null;
    if (act === 'rest' && called)
      root.querySelector<HTMLElement>(`[data-p="sheet"][data-sheet="${called}"]`)?.click();
    asked = null;
    called = null;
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
    },
    ask: (ask) => {
      asked = ask;
      say(`Мастер просит бросок: ${askLabel(ask).replace(/^Проверка: /, '')}.`, [
        ['roll', 'Бросить'],
        ['later', 'Не сейчас'],
      ]);
    },
    rest: (rest) => {
      // The DM calls it; the player rests on the card's own sheet (the dice, the features).
      called = rest.rest;
      say(`Мастер объявил ${rest.rest === 'long' ? 'долгий' : 'короткий'} отдых.`, [
        ['rest', 'Отдохнуть'],
        ['later', 'Позже'],
      ]);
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
    over: () => {
      say(
        'Вечер окончен — спасибо за игру! Герой, его вещи и записи сохранены на этом телефоне: в следующий раз откройте ту же карточку.',
        [['ok', 'Понятно']],
      );
    },
    stop: () => {
      root.removeEventListener('click', onClick);
      notice.remove();
    },
  };
}
