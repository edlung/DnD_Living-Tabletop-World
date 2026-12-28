import type { Campaign, Hero } from '../data.ts';
import { h, raw, store, type Html } from '../html.ts';
import { HIT_DIE } from '../levels.ts';
import { COINS, type Coin } from '../player/purse.ts';
import { newId, type Gift } from '../remote/hand.ts';
import { roll, type Sides } from '../roll.ts';
import { abilityMod, level } from '../sheet.ts';
import { byMaster, healthOf, keepByMaster } from './hero-health.ts';

/**
 * What the book writes down for a hero whose player holds no phone (study of 2026-12-28, proposal 7):
 * the purse, the things and the letters that a phone would keep, and the hit dice an hour by the fire
 * spends. It lies on the hero's page; when a phone comes, all of it goes there in one press.
 */
export interface Bag {
  readonly coins: Readonly<Partial<Record<Coin, number>>>;
  readonly things: readonly {
    readonly id: string;
    readonly name: string;
    readonly note?: string;
  }[];
  readonly letters: readonly {
    readonly id: string;
    readonly title: string;
    readonly text: string;
  }[];
}
const EMPTY: Bag = { coins: {}, things: [], letters: [] };
const MOST = 40;

const bagKey = (campaign: Pick<Campaign, 'id'>): string => `herobag:${campaign.id}`;
const bags = (campaign: Pick<Campaign, 'id'>): Readonly<Record<string, Bag>> =>
  store.get<Record<string, Bag>>(bagKey(campaign), {});
export const bagOf = (campaign: Pick<Campaign, 'id'>, hero: string): Bag =>
  bags(campaign)[hero] ?? EMPTY;
function keep(campaign: Pick<Campaign, 'id'>, hero: string, bag: Bag): void {
  store.set(bagKey(campaign), { ...bags(campaign), [hero]: bag });
}

/** What was handed over is written down as the phone would have it. */
export function putInBag(
  campaign: Pick<Campaign, 'id'>,
  hero: string,
  gift: Omit<Gift, 'id'>,
): void {
  const was = bagOf(campaign, hero);
  const { found, coins, note, handout } = gift;
  const letters = [
    ...(note ? [{ id: newId(), title: 'Записка мастера', text: note }] : []),
    ...(handout ? [{ id: newId(), title: handout.title, text: handout.text }] : []),
  ];
  keep(campaign, hero, {
    coins: coins
      ? { ...was.coins, [coins.coin]: (was.coins[coins.coin] ?? 0) + coins.n }
      : was.coins,
    things: [
      ...was.things,
      ...(found
        ? [{ id: newId(), name: found.name, ...(found.note ? { note: found.note } : {}) }]
        : []),
    ].slice(-MOST),
    letters: [...was.letters, ...letters].slice(-MOST),
  });
}

export function takeFromBag(campaign: Pick<Campaign, 'id'>, hero: string, id: string): void {
  const was = bagOf(campaign, hero);
  keep(campaign, hero, {
    ...was,
    things: was.things.filter((x) => x.id !== id),
    letters: was.letters.filter((x) => x.id !== id),
  });
}

/** Coins given or spent; no purse goes below nothing. */
export function countCoins(
  campaign: Pick<Campaign, 'id'>,
  hero: string,
  coin: Coin,
  by: number,
): number {
  const was = bagOf(campaign, hero);
  const now = Math.max(0, (was.coins[coin] ?? 0) + Math.round(by));
  keep(campaign, hero, { ...was, coins: { ...was.coins, [coin]: now } });
  return now;
}

/** The bag as gifts for a phone that has come; each goes by its own word. */
export function bagGifts(campaign: Pick<Campaign, 'id'>, hero: string): readonly Gift[] {
  const { coins, things, letters } = bagOf(campaign, hero);
  return [
    ...COINS.flatMap(({ id: coin }) => {
      const n = coins[coin] ?? 0;
      return n > 0 ? [{ id: newId(), coins: { coin, n } }] : [];
    }),
    ...things.map(({ id, name, note }) => ({ id, found: { name, ...(note ? { note } : {}) } })),
    ...letters.map(({ id, title, text }) => ({ id, handout: { title, text } })),
  ];
}
/** One gift of the bag has reached the phone. */
export function sentFromBag(campaign: Pick<Campaign, 'id'>, hero: string, gift: Gift): void {
  if (gift.coins) countCoins(campaign, hero, gift.coins.coin, -gift.coins.n);
  else takeFromBag(campaign, hero, gift.id);
}

/** «15 зм, 3 см», or nothing for an empty purse. */
export const purseWords = ({ coins }: Bag): string =>
  COINS.flatMap(({ id, short }) => (coins[id] ? [`${String(coins[id])} ${short}`] : [])).join(', ');
export const bagIsEmpty = (bag: Bag): boolean =>
  !purseWords(bag) && !bag.things.length && !bag.letters.length;

/** The hero's page: the purse with its two presses, the things and the letters. */
export function bagCard(
  campaign: Campaign,
  hero: Hero,
  phone: boolean,
  link: (act: string, data: Readonly<Record<string, string | number>>, words: string) => Html,
): Html {
  const bag = bagOf(campaign, hero.key);
  if (phone && bagIsEmpty(bag)) return raw('');
  const line = (id: string, words: Html) =>
    h`<li data-k="${id}"><span>${words}</span>${link('g-bag-off', { hero: hero.key, id }, 'Убрать')}</li>`;
  const step = (by: 1 | -1, words: string) =>
    h`<button type="button" class="step" data-k="coins${by}" data-act="g-coins" data-hero="${hero.key}" data-by="${by}" aria-label="${words}: ${hero.name}" title="${words}">${by < 0 ? '−' : '+'}</button>`;
  return h`<section class="bag" data-k="bag-${hero.key}"><div class="mend-row purse-row" data-hero="${hero.key}"><b>Кошелёк: ${purseWords(bag) || 'пусто'}.</b><label><span class="sr">Сколько монет: ${hero.name}</span><input name="coins" type="number" inputmode="numeric" min="1" max="999999" placeholder="0" /></label><select name="coin" aria-label="Какие монеты">${COINS.map((x) => h`<option value="${x.id}" ${x.id === 'gp' ? 'selected' : ''}>${x.name.toLowerCase()}</option>`)}</select>${step(-1, 'Потратить')}${step(1, 'Дать')}</div>
    ${
      bag.things.length || bag.letters.length
        ? h`<ul class="bag-list">${bag.things.map((x) => line(x.id, h`<b>${x.name}</b>${x.note ? h`. ${x.note}` : ''}`))}${bag.letters.map((x) => line(x.id, h`<b>${x.title}</b>${x.title === 'Записка мастера' ? h`. ${x.text}` : ''}`))}</ul>`
        : ''
    }${phone ? h`<p>${link('g-bag-send', { hero: hero.key }, 'Передать всё это на телефон')}</p>` : ''}</section>`;
}

// ---- An hour by the fire ----
const diceKey = (campaign: Pick<Campaign, 'id'>): string => `herodice:${campaign.id}`;
const spent = (campaign: Pick<Campaign, 'id'>): Readonly<Record<string, number>> =>
  store.get<Record<string, number>>(diceKey(campaign), {});

export interface Dice {
  readonly sides: number;
  readonly left: number;
  readonly total: number;
}
export function diceOf(campaign: Pick<Campaign, 'id'>, hero: Hero): Dice {
  const total = level(hero.sheet);
  const sides = HIT_DIE[hero.sheet.classes[0]?.classId ?? ''] ?? 8;
  return { sides, total, left: Math.max(0, total - (spent(campaign)[hero.key] ?? 0)) };
}

/** Why no hit die is thrown for this hero; null when one can be. */
export function dieRefusal(campaign: Pick<Campaign, 'id'>, hero: Hero): string | null {
  const { hp, max } = healthOf(campaign, hero);
  if (hp >= max) return 'хиты полные';
  if (hp === 0) return 'без сознания';
  return diceOf(campaign, hero).left ? null : 'кости хитов кончились';
}

/** One hit die, thrown by the book; a table with its own dice writes the healing on the hero's page. */
export function spendDie(
  campaign: Pick<Campaign, 'id'>,
  hero: Hero,
  /** What fell on the player's own die; the book throws without it. */
  told?: number,
): {
  readonly die: number;
  readonly healed: number;
  readonly hp: number;
  readonly max: number;
} | null {
  if (dieRefusal(campaign, hero)) return null;
  const { sides } = diceOf(campaign, hero);
  const { hp, max, temp } = healthOf(campaign, hero);
  // A number the die does not have is a slip of the pen: nothing is thrown or spent in its place.
  if (told !== undefined && !(Number.isInteger(told) && told >= 1 && told <= sides)) return null;
  const die =
    told ??
    roll({
      label: hero.name,
      dice: [{ sides: sides as Sides, count: 1 }],
      modifier: 0,
    }).total;
  const now = Math.min(max, hp + Math.max(1, die + abilityMod(hero.sheet, 'con')));
  keepByMaster(campaign, {
    ...byMaster(campaign),
    [hero.key]: { hp: now, max, temp, manual: true },
  });
  store.set(diceKey(campaign), {
    ...spent(campaign),
    [hero.key]: (spent(campaign)[hero.key] ?? 0) + 1,
  });
  return { die, healed: now - hp, hp: now, max };
}

/** What a night changes, to be brought back when it was called by mistake. */
export function nightBefore(campaign: Pick<Campaign, 'id'>): () => void {
  const [health, dice] = [byMaster(campaign), spent(campaign)];
  return () => {
    keepByMaster(campaign, health);
    store.set(diceKey(campaign), dice);
  };
}
export function wholeDice(campaign: Pick<Campaign, 'id'>): void {
  store.drop(diceKey(campaign));
}
