import { validIds } from '../remote/status.ts';
import { askAgree } from './card-agree.ts';
import { keepTold, paintAnnals, readTold } from './card-annals.ts';
import { describeVitals, vitals, readVitals } from '../remote/vitals.ts';
import { soundOn } from '../sound.ts';
import { readAsk, readGift, readHurt, readRest } from '../remote/hand.ts';
import { heardField } from '../remote/field.ts';
import { readTurn, wordFor, type RemoteTurn, type TurnWord } from '../remote/turn.ts';
import { bindHand, type HandHost } from './card-hand.ts';
import { readDiaryAsk } from '../remote/diary-share.ts';
import { bindHurt } from './card-hurt.ts';
import { pauseSeen } from './card-pause.ts';
import { steadyHead } from './card-steady.ts';

/**
 * What the card does with the book's word (offline Stage 1550, ADR 0095). For now the fight's
 * turn: a line under the card's header that stays in view — «Ваш ход» loud and once felt (the
 * phone hums where it can), «Вы следующий» as a heads-up, else who acts and the round. The book
 * says the turn again every 20 seconds; a line not heard for 75 seconds is taken away, since a
 * phone that lost the table must not go on saying «Ваш ход».
 */
const STALE_MS = 75_000;

const WORDS: Readonly<Record<Exclude<TurnWord, 'none'>, (turn: RemoteTurn) => string>> = {
  yours: () => 'Ваш ход!',
  next: (turn) => `Вы следующий — ходит ${turn.name}`,
  other: (turn) => `Ходит ${turn.name}`,
};

function hum(): void {
  try {
    if (soundOn() && 'vibrate' in navigator) navigator.vibrate([140, 70, 140]);
  } catch {
    // A phone that refuses says it with the line alone.
  }
}

export function bindTell(host: HandHost): {
  readonly heard: (word: {
    readonly kind: string;
    readonly body: Readonly<Record<string, unknown>>;
  }) => void;
  readonly finishHurt: (lost?: number) => void;
  readonly stop: () => void;
} {
  const { root, hero } = host;
  // What the DM hands this player and asks of this phone (offline Stage 1570).
  const hand = bindHand(host);
  // Damage the DM's fight dealt this hero (playtest 2026-12-09, finding 3).
  const hurts = bindHurt(host);
  const line = root.querySelector<HTMLElement>('.turn-line');
  let was: TurnWord = 'none';
  let stale = 0;
  const show = (turn: RemoteTurn | null) => {
    window.clearTimeout(stale);
    const word = turn ? wordFor(turn, hero) : 'none';
    // The line stands in the card's head: the card under it must not move with it.
    if (line)
      steadyHead(root, () => {
        line.hidden = word === 'none' || !turn;
        line.dataset['turn'] = word;
        line.innerHTML = '';
        if (turn && word !== 'none') {
          const round = document.createElement('span');
          round.className = 'turn-round';
          round.textContent = `Раунд ${String(turn.round)}`;
          const text = document.createElement('b');
          text.textContent = WORDS[word](turn);
          line.append(text, round);
        }
      });
    if (word !== 'none') hand.started();
    if (word === 'yours' && was !== 'yours') hum();
    was = word;
    if (word !== 'none')
      stale = window.setTimeout(() => {
        show(null);
      }, STALE_MS);
  };
  return {
    heard: (word) => {
      if (word.kind === 'health') {
        const before = readVitals(word.body['before']),
          book = readVitals(word.body['book']);
        const matches = () =>
          JSON.stringify(vitals({ ...host.kept(), max: host.kept().max ?? 0 })) ===
          JSON.stringify(before);
        if (!before || !book || book.max !== before.max || !matches()) return;
        void askAgree(
          host.root,
          `Мастер предлагает сверить хиты. На листе ${describeVitals(before)}, в книге ${describeVitals(book)}. Взять из книги?`,
          'Взять',
          'Оставить свои',
        ).then((agreed) => {
          if (!agreed || !matches()) return;
          host.save({ ...host.kept(), ...book });
          host.refresh();
          host.hurtConfirmed();
        });
      } else if (word.kind === 'turn') {
        const turn = readTurn(word.body);
        if (turn) show(turn);
      } else if (word.kind === 'field') {
        heardField(word.body);
      } else if (word.kind === 'gift') {
        const gift = readGift(word.body);
        if (gift) hand.gift(gift);
      } else if (word.kind === 'ask') {
        const ask = readAsk(word.body);
        if (ask) hand.ask(ask);
      } else if (word.kind === 'rest') {
        const rest = readRest(word.body);
        if (rest) hand.rest(rest);
      } else if (word.kind === 'diary') {
        // The DM asks for this phone's diary (offline Stage 1750).
        const ask = readDiaryAsk(word.body);
        if (ask) hand.diary(ask);
      } else if (word.kind === 'withdraw') {
        if (validIds(word.body['ids'])) hurts.withdraw(word.body['ids']);
      } else if (word.kind === 'hurt') {
        const hurt = readHurt(word.body);
        if (hurt) hurts.heard(hurt);
      } else if (word.kind === 'paused') {
        // The DM answered a call for a pause: only the card that asked says so (finding 4).
        if (pauseSeen(host.campaign)) hand.seen();
      } else if (word.kind === 'evening') {
        // «Закончить вечер» in the DM's book (playtest 2026-12-09, finding 14).
        const story = readTold(word.body['story']);
        if (story) {
          keepTold(host.campaign, story);
          paintAnnals(host.root, host.campaign);
        }
        if (word.body['over'] === true && was === 'none') hand.over(story?.final === true);
        if (word.body['over'] === false) hand.started();
      } else if (word.kind === 'twice') hand.twice();
    },
    finishHurt: hurts.finishEdit,
    stop: () => {
      window.clearTimeout(stale);
      hand.stop();
      hurts.stop();
    },
  };
}
