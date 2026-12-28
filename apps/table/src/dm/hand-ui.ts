import { recordRequest, requestList, refreshRequests } from './roll-requests.ts';
import type { Campaign } from '../data.ts';
import { h, icon, must, raw, type Html } from '../html.ts';
import { COINS, MAX_COINS, NAME_MAX, NOTE_MAX, type Coin } from '../player/purse.ts';
import {
  giftWords,
  HANDOUT_TEXT_MAX,
  HANDOUT_TITLE_MAX,
  newId,
  NOTE_TEXT_MAX,
  type Ask,
  type Gift,
} from '../remote/hand.ts';
import { relayAvailable, sendPersonalGift, sendTell } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { optionName } from './evening-extras.ts';
import { restByDm } from './fight-store.ts';
import { write as writeJournal } from './journal.ts';
import { putInBag, wholeDice } from './hero-bag.ts';
import { seatOf } from './phones.ts';
import { coinsEach, markGiven } from './reward.ts';

/**
 * The DM hands one player something, or asks a phone for a roll (offline Stage 1570, ADR 0096).
 * «Передать игроку» on a hero's page opens a slip: a found thing, coins, a note for that player's
 * eyes, one of the book's handouts — whatever is filled goes as one gift. «Попросить бросок на
 * телефоне» on a scene's check asks one hero or all for that check; the difficulty stays in the
 * book. Both go over the relay as the book's word (ADR 0095), so they need the internet, and the
 * slip says how many phones were there to hear.
 */
const coinShort = (coin: Coin): string => COINS.find((c) => c.id === coin)?.short ?? coin;

const heardWords = (count: number | null): string =>
  count === null
    ? 'Нет связи с телефонами: скажите вслух или дайте лист героя.'
    : count === 0
      ? 'Ни один телефон стола сейчас не на связи: скажите вслух и повторите позже.'
      : `Ушло. Телефонов на связи: ${String(count)}. Игрок с закрытым листом этого не увидит.`;

interface Slip {
  readonly layer: HTMLElement;
  readonly sending: (text: string) => void;
  readonly say: (text: string) => void;
  /**
   * The word went: the slip says so, its fields are empty again and its one button is «Готово»
   * (playtest 2026-12-09, finding 17: a slip that looked as before invited a second press). A
   * field touched after that brings the sending button back, for the next thing to hand.
   */
  readonly done: (text: string) => void;
  readonly close: () => void;
}

function openSlip(
  target: HTMLElement,
  name: string,
  title: string,
  eyebrow: string,
  body: Html,
  send: string,
  press: (slip: Slip) => void,
): void {
  const dm = target.closest<HTMLElement>('.dm');
  if (!dm) return;
  dm.querySelector(`.${name}`)?.remove();
  const layer = document.createElement('div');
  layer.className = `book-overlay note-editor hand-editor ${name}`;
  layer.innerHTML =
    h`<div class="book-slip" role="dialog" aria-modal="true" aria-labelledby="${name}-title">
    <header class="slip-top"><div><span class="eyebrow">${eyebrow}</span><h3 id="${name}-title">${title}</h3></div>
      <button type="button" class="slip-x" data-hand="close" aria-label="Закрыть">${icon('close')}</button></header>
    ${body}
    <p class="hand-said" role="status" aria-live="polite"></p>
    <div class="slip-actions">
      <button type="button" class="paper-btn is-quiet" data-hand="close">Закрыть</button>
      <button type="button" class="paper-btn is-primary" data-hand="send">${send}</button>
    </div>
  </div>`.text;
  const close = () => {
    layer.remove();
    window.removeEventListener('keydown', onKey, true);
    if (target.isConnected) target.focus();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    close();
  };
  const sendButton = () => must<HTMLButtonElement>(layer, '.slip-actions .is-primary');
  const again = () => {
    const button = sendButton();
    if (button.dataset['hand'] === 'send') return;
    button.dataset['hand'] = 'send';
    button.textContent = send;
    must<HTMLElement>(layer, '.slip-actions .is-quiet').hidden = false;
  };
  const status = must<HTMLElement>(layer, '.hand-said');
  const controls = layer.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLButtonElement
  >('input, textarea, select, [data-pick], .slip-actions .is-primary');
  const show = (text: string, pending = false) => {
    for (const field of controls) field.disabled = pending;
    sendButton().setAttribute('aria-busy', String(pending));
    status.textContent = text;
  };
  const slip: Slip = {
    layer,
    close,
    sending: (text) => {
      show(text, true);
    },
    say: (text) => {
      show(text);
    },
    done: (text) => {
      show(text);
      for (const field of layer.querySelectorAll<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >('input, textarea, select'))
        field.value = '';
      const button = sendButton();
      button.dataset['hand'] = 'close';
      button.textContent = 'Готово';
      must<HTMLElement>(layer, '.slip-actions .is-quiet').hidden = true;
      button.focus();
    },
  };
  layer.addEventListener('input', again);
  layer.addEventListener('click', (event) => {
    const pressed = (event.target as Element).closest<HTMLElement>('[data-hand], [data-pick]');
    if (!pressed) {
      if (event.target === layer) close();
      return;
    }
    if (pressed.hasAttribute('disabled')) return;
    if (pressed.dataset['pick']) {
      // One of a group: a coin's kind, a hero, a way of the check.
      for (const other of layer.querySelectorAll<HTMLElement>(
        `[data-pick="${pressed.dataset['pick']}"]`,
      ))
        other.setAttribute('aria-pressed', String(other === pressed));
      again();
      return;
    }
    if (pressed.dataset['hand'] === 'send') press(slip);
    else close();
  });
  window.addEventListener('keydown', onKey, true);
  dm.append(layer);
  (
    layer.querySelector<HTMLElement>('input, textarea, [data-pick]') ?? must(layer, '.slip-x')
  ).focus();
}

const picked = (layer: HTMLElement, group: string): string =>
  layer.querySelector<HTMLElement>(`[data-pick="${group}"][aria-pressed="true"]`)?.dataset[
    'value'
  ] ?? '';

// An unchanged retry from the open slip must use the original id. The player's sheet
// already remembers recent gift ids, even if the reply to the book got lost.
function giftDraft() {
  let last: { key: string; gift: Gift } | undefined;
  return {
    prepare(fields: Omit<Gift, 'id'>): Gift {
      const key = JSON.stringify(fields);
      if (last?.key !== key) last = { key, gift: { id: newId(), ...fields } };
      return last.gift;
    },
    sent() {
      last = undefined;
    },
  };
}

function handSlip(campaign: Campaign, target: HTMLElement): void {
  const hero = campaign.heroes.find((x) => x.key === target.dataset['hero']);
  if (!hero) return;
  const body = (phone: boolean) => h`<div class="hand-form">
    <label class="note-field"><span>Находка</span><input type="text" name="found" maxlength="${NAME_MAX}" autocomplete="off" placeholder="Что герой получил" /></label>
    <label class="note-field"><span>Что это (необязательно)</span><input type="text" name="about" maxlength="${NOTE_MAX}" autocomplete="off" /></label>
    <div class="hand-coins"><label class="note-field"><span>Монеты</span><input type="number" name="coins" inputmode="numeric" min="0" max="${MAX_COINS}" step="1" autocomplete="off" /></label>
      <span class="hand-picks" role="group" aria-label="Какие монеты">${COINS.map(
        (coin) =>
          h`<button type="button" data-pick="coin" data-value="${coin.id}" aria-pressed="${String(coin.id === 'gp')}">${coin.name}</button>`,
      )}</span></div>
    <label class="note-field"><span>Записка герою</span><textarea name="note" maxlength="${NOTE_TEXT_MAX}" rows="3"></textarea></label>
    ${
      campaign.handouts.length
        ? h`<label class="note-field"><span>Раздатка из книги</span><select name="handout"><option value="">— не передавать —</option>${campaign.handouts.map((x) => h`<option value="${x.key}">${x.title}</option>`)}</select></label>`
        : raw('')
    }
    <p class="note-hint">${phone ? 'Вещь и монеты лягут в лист героя сразу. Лист должен быть открыт на одном телефоне.' : 'Телефона у игрока нет. Монеты, вещи и письма запомнит книга: они лежат на странице героя, на закладке «Герои».'}</p>
  </div>`;
  const draft = giftDraft();
  // Without a phone the book itself keeps what the hero was given.
  const phone = relayAvailable() && seatOf(campaign.id, hero.key) > 0;
  const send = phone ? 'Передать' : 'Записать за героем';
  const title = phone ? 'Передать игроку' : 'Записать за героем';
  openSlip(target, 'hand-slip', title, hero.name, body(phone), send, (slip) => {
    const field = (name: string) =>
      slip.layer.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
        `[name="${name}"]`,
      )?.value ?? '';
    const found = field('found').trim();
    const n = Math.floor(Number(field('coins')));
    const coin = picked(slip.layer, 'coin') as Coin;
    const note = field('note').trim();
    const handout = campaign.handouts.find((x) => x.key === field('handout'));
    const gift = draft.prepare({
      ...(found
        ? {
            found: {
              name: found,
              ...(field('about').trim() ? { note: field('about').trim() } : {}),
            },
          }
        : {}),
      ...(n >= 1 && n <= MAX_COINS ? { coins: { coin, n } } : {}),
      ...(note ? { note } : {}),
      ...(handout
        ? {
            handout: {
              title: handout.title.slice(0, HANDOUT_TITLE_MAX),
              text: handout.text.slice(0, HANDOUT_TEXT_MAX),
            },
          }
        : {}),
    });
    const words = giftWords(gift, coinShort);
    if (!words) {
      slip.say('Заполните хотя бы одно: находку, монеты, записку или лист из книги.');
      return;
    }
    const writtenDown = (why: string) => {
      putInBag(campaign, hero.key, gift);
      draft.sent();
      slip.close();
      writeJournal(campaign, 'note', `Передано герою ${hero.name}: ${words}`, { begins: false });
      window.dispatchEvent(
        new CustomEvent('ltw-bag', {
          detail: `${why}${hero.name}: ${words}. Записано на странице героя.`,
        }),
      );
    };
    if (!phone) {
      writtenDown('');
      return;
    }
    slip.sending('Передаём…');
    void sendPersonalGift(tableRoom(campaign.id), campaign.id, hero.key, { ...gift }).then(
      (result) => {
        if (result === 'absent') {
          writtenDown('Лист героя закрыт. ');
          return;
        }
        if (result === 'ambiguous') {
          slip.say(
            'Открыто несколько копий листа героя. Оставьте одну у нужного игрока и повторите отправку.',
          );
          return;
        }
        if (result === 'unknown') {
          slip.say(
            'Нет подтверждения. Проверьте связь и версию сервера. Для повтора на тот же лист оставьте поля без изменений.',
          );
          return;
        }
        draft.sent();
        slip.done(`Ушло на телефон: ${hero.name}.`);
        writeJournal(campaign, 'note', `Передано герою ${hero.name}: ${words}`);
      },
    );
  });
}

function askSlip(campaign: Campaign, target: HTMLElement): void {
  const read = (): Omit<Ask, 'id'>[] => {
    try {
      return JSON.parse(target.dataset['ways'] ?? '[]') as Omit<Ask, 'id'>[];
    } catch {
      return [];
    }
  };
  const ways = read().map((way): Ask & { dc?: number } => ({ ...way, id: '' }));
  const named = ways.filter((way) => optionName(way) !== null);
  if (!named.length) return;
  // Asked from a burst: the one hero it caught is the one to ask.
  const marked = target.dataset['who'] ? (JSON.parse(target.dataset['who']) as string[]) : [];
  const only = marked.length === 1 ? marked[0] : undefined;
  const body = h`<div class="hand-form">
    ${
      named.length > 1
        ? h`<div class="hand-group"><span>Какой бросок</span><span class="hand-picks" role="group" aria-label="Какой бросок">${named.map(
            (way, i) =>
              h`<button type="button" data-pick="way" data-value="${i}" aria-pressed="${String(i === 0)}">${optionName(way) ?? ''}${way.dc ? h` · Сл ${way.dc}` : ''}</button>`,
          )}</span></div>`
        : h`<p class="hand-one"><b>${optionName(named[0] ?? { kind: '' }) ?? ''}</b></p>`
    }
    <div class="hand-group"><span>Кого просим</span><span class="hand-picks" role="group" aria-label="Кого просим">
      <button type="button" data-pick="who" data-value="" aria-pressed="${String(!only)}">Всех</button>
      ${campaign.heroes.map((hero) => h`<button type="button" data-pick="who" data-value="${hero.key}" aria-pressed="${String(hero.key === only)}">${hero.name}</button>`)}
    </span></div>
    <div data-requests>${requestList(campaign)}</div><p class="note-hint">На телефоне появится просьба с кнопкой «Бросить». Сложность остаётся в книге; результат придёт на телевизор, если у игрока включено «На стол».</p>
  </div>`;
  openSlip(
    target,
    'ask-slip',
    'Попросить бросок на телефоне',
    'Проверка',
    body,
    'Попросить',
    (slip) => {
      const way = named[Number(picked(slip.layer, 'way') || 0)] ?? named[0];
      const who = picked(slip.layer, 'who');
      if (!way) return;
      slip.sending('Просим…');
      const { kind, skill, ability } = way;
      const id = newId();
      const check = { kind, ...(skill ? { skill } : {}), ...(ability ? { ability } : {}) };
      const page = Number(target.dataset['origin'] ?? 0);
      const scene = target.dataset['scene'] || 'Проверка';
      recordRequest(campaign.id, {
        id,
        page,
        scene,
        to: who || null,
        option: { check, ...(way.dc ? { dc: way.dc } : {}) },
        seen: [],
        answered: [],
      });
      const dm = target.closest<HTMLElement>('.dm');
      if (dm) refreshRequests(dm, campaign);
      void sendTell(tableRoom(campaign.id), {
        v: 1,
        campaign: campaign.id,
        kind: 'ask',
        to: who || null,
        body: { id, ...check },
      }).then((count) => {
        const to = campaign.heroes.find((x) => x.key === who);
        if (count) {
          const whoSaid = to
            ? `${to.name} · ждём подтверждения от листа`
            : 'Отправлено всем открытым листам';
          slip.done(`${whoSaid}. Телефонов на связи: ${count}.`);
          // Asked from a burst: the answers come to its own list.
          if (target.dataset['who'] !== undefined) window.setTimeout(slip.close, 900);
        } else if (to && count === 0) {
          slip.say(`${to.name} · лист не подключён. Попросите игрока открыть или обновить лист.`);
        } else slip.say(heardWords(count));
      });
    },
  );
}

/** «Выдать столу» at a line of the evening's reward: the line and its coins to every card at once. */
function rewardSlip(campaign: Campaign, target: HTMLElement): void {
  const chapter = campaign.chapters.find((c) => String(c.number) === target.dataset['chapter']);
  const line = chapter?.reward?.[Number(target.dataset['line'])];
  if (!line) return;
  const each = coinsEach(line);
  const body = h`<div class="hand-form">
    <label class="note-field"><span>Записка каждому игроку</span><textarea name="note" maxlength="${NOTE_TEXT_MAX}" rows="4">${line.slice(0, NOTE_TEXT_MAX)}</textarea></label>
    <div class="hand-coins"><label class="note-field"><span>Монеты каждому</span><input type="number" name="coins" inputmode="numeric" min="0" max="${MAX_COINS}" step="1" autocomplete="off" value="${each ? String(each.n) : ''}" /></label>
      <span class="hand-picks" role="group" aria-label="Какие монеты">${COINS.map(
        (coin) =>
          h`<button type="button" data-pick="coin" data-value="${coin.id}" aria-pressed="${String(coin.id === (each?.coin ?? 'gp'))}">${coin.name}</button>`,
      )}</span></div>
    <p class="note-hint">Получит каждый открытый лист героя: монеты лягут в кошелёк, записка — в письма. Героям без телефона монеты запишет книга, а записку прочтите вслух.</p>
  </div>`;
  const draft = giftDraft();
  openSlip(target, 'reward-slip', 'Выдать столу', 'Награда', body, 'Выдать всем', (slip) => {
    const note = (
      slip.layer.querySelector<HTMLTextAreaElement>('[name="note"]')?.value ?? ''
    ).trim();
    const n = Math.floor(
      Number(slip.layer.querySelector<HTMLInputElement>('[name="coins"]')?.value ?? ''),
    );
    const gift = draft.prepare({
      ...(n >= 1 && n <= MAX_COINS
        ? { coins: { coin: picked(slip.layer, 'coin') as Coin, n } }
        : {}),
      ...(note ? { note } : {}),
    });
    const words = giftWords(gift, coinShort);
    if (!words) {
      slip.say('Оставьте записку или впишите монеты.');
      return;
    }
    /** Heroes without a phone: the coins lie on their pages. */
    const others = campaign.heroes.filter(
      (hero) => !relayAvailable() || !seatOf(campaign.id, hero.key),
    );
    const given = (said: string) => {
      const { coins } = gift;
      if (coins) for (const hero of others) putInBag(campaign, hero.key, { coins });
      draft.sent();
      slip.done(
        `${said}${coins && others.length ? ` Монеты записаны в книге: ${others.map((hero) => hero.name).join(', ')}.` : ''}`,
      );
      writeJournal(campaign, 'note', `Выдано столу: ${words}`);
      markGiven(campaign, chapter.number, Number(target.dataset['line']));
      target.classList.add('is-given');
      target.querySelector('span')?.replaceChildren('Выдано · ещё раз');
      window.dispatchEvent(new Event('ltw-bag'));
    };
    if (others.length === campaign.heroes.length) {
      given('Выдано.');
      return;
    }
    slip.sending('Передаём…');
    void sendTell(tableRoom(campaign.id), {
      v: 1,
      campaign: campaign.id,
      kind: 'gift',
      to: null,
      body: { ...gift },
    }).then((count) => {
      if (!count) {
        slip.say(heardWords(count));
        return;
      }
      given(`Выдано. Телефонов на связи: ${String(count)}.`);
    });
  });
}

function restSlip(campaign: Campaign, target: HTMLElement): void {
  const far = relayAvailable();
  const body = h`<div class="hand-form">
    <div class="hand-group"><span>Какой отдых</span><span class="hand-picks" role="group" aria-label="Какой отдых">
      <button type="button" data-pick="rest" data-value="short" aria-pressed="true">Короткий (час)</button>
      <button type="button" data-pick="rest" data-value="long" aria-pressed="false">Долгий (ночь)</button>
    </span></div>
    <p class="note-hint">${far ? 'На телефонах появится «Мастер объявил отдых» с кнопкой: каждый игрок отдыхает на своём листе — кости хитов, умения, ячейки.' : 'Скажите игрокам вслух: каждый отдыхает на своём листе.'} Героев, чьи хиты вы ведёте в бою сами, долгий отдых восстановит здесь.</p>
  </div>`;
  openSlip(target, 'rest-slip', 'Объявить отдых', 'Всему столу', body, 'Объявить', (slip) => {
    if (far) slip.sending('Объявляем…');
    void declareRest(campaign, picked(slip.layer, 'rest') === 'long' ? 'long' : 'short').then(
      (words) => {
        slip.done(words);
      },
    );
  });
}

/**
 * A rest for the whole table: written in the journal, given to the heroes the DM keeps by hand,
 * told to the phones that hear. Answers what came of it, in words. The rest is declared whether or
 * not a phone heard it.
 */
export async function declareRest(campaign: Campaign, rest: 'short' | 'long'): Promise<string> {
  const mine = rest === 'long' ? restByDm(campaign) : 0;
  if (rest === 'long') wholeDice(campaign);
  const here = mine ? ` Героев, которых ведёте вы, восстановлено: ${String(mine)}.` : '';
  writeJournal(
    campaign,
    'note',
    rest === 'long' ? 'Объявлен долгий отдых' : 'Объявлен короткий отдых',
  );
  // A table without a phone needs no word of its phones.
  if (!relayAvailable() || !campaign.heroes.some((hero) => seatOf(campaign.id, hero.key)))
    return rest === 'long'
      ? `Ночь прошла.${here || ' Хиты у всех полные.'}`
      : 'Час у огня прошёл. Кто ранен, тратит кости хитов: они стоят под именами.';
  const count = await sendTell(tableRoom(campaign.id), {
    v: 1,
    campaign: campaign.id,
    kind: 'rest',
    to: null,
    body: { id: newId(), rest },
  });
  return `${heardWords(count)}${here}`;
}

/** One of the book's handouts for one player's phone; answers what came of it, in words. */
export async function giveHandout(
  campaign: Campaign,
  heroKey: string,
  handoutKey: string,
): Promise<string> {
  const hero = campaign.heroes.find((x) => x.key === heroKey);
  const handout = campaign.handouts.find((x) => x.key === handoutKey);
  if (!hero || !handout) return '';
  const result = await sendPersonalGift(tableRoom(campaign.id), campaign.id, hero.key, {
    id: newId(),
    handout: {
      title: handout.title.slice(0, HANDOUT_TITLE_MAX),
      text: handout.text.slice(0, HANDOUT_TEXT_MAX),
    },
  });
  if (result === 'absent') return `${hero.name}: телефон не на связи. Положите лист на стол.`;
  if (result === 'ambiguous')
    return `${hero.name}: героя открыли два телефона, пусть останется один.`;
  if (result === 'unknown') return `${hero.name}: подтверждения нет, попробуйте ещё раз.`;
  writeJournal(campaign, 'note', `Передано герою ${hero.name}: ${handout.title}`);
  return `«${handout.title}» теперь у героя ${hero.name}.`;
}

/**
 * The presses; false always: the page behind a slip stays as it is. A rest is called and a thing
 * handed over with or without the relay; asking for a roll needs it.
 */
export function handAction(campaign: Campaign, act: string, target: HTMLElement): boolean {
  if (act === 'rest-all') restSlip(campaign, target);
  if (act === 'hero-hand') handSlip(campaign, target);
  else if (act === 'reward-give') rewardSlip(campaign, target);
  else if (act === 'ask-roll' && relayAvailable()) askSlip(campaign, target);
  return false;
}

/** Whether the book can reach the phones at all (the web version with its relay). */
export const canHand = (): boolean => relayAvailable();
