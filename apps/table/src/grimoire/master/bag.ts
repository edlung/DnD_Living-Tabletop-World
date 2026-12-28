import {
  bagGifts,
  bagOf,
  countCoins,
  diceOf,
  dieRefusal,
  sentFromBag,
  spendDie,
  takeFromBag,
} from '../../dm/hero-bag.ts';
import { write } from '../../dm/journal.ts';
import { COINS, isCoin } from '../../player/purse.ts';
import { sendPersonalGift } from '../../remote/relay.ts';
import { tableRoom } from '../../remote/room.ts';
import type { Hero } from '../../data.ts';
import { hits } from '../../words.ts';
import type { Desk } from './desk.ts';

/** A hit die by the fire: the book's, or the number a player's own die has shown. */
function hitDie(
  campaign: Desk['campaign'],
  hero: Hero,
  say: (text: string) => void,
  told?: number,
): boolean {
  const spent = spendDie(campaign, hero, told);
  if (!spent) return false;
  say(
    `${hero.name}: на кости ${String(spent.die)}, вернулось ${hits(spent.healed)}, теперь ${String(spent.hp)} из ${String(spent.max)}.`,
  );
  return true;
}
/** True when the field held such a number. */
export function toldDie(
  { campaign }: Desk,
  field: EventTarget | null,
  say: (text: string) => void,
): boolean {
  if (!(field instanceof HTMLInputElement)) return false;
  const hero = campaign.heroes.find((x) => x.key === field.dataset['hitdie']);
  const n = Number(field.value);
  if (!hero || field.value.trim() === '' || !Number.isFinite(n)) return false;
  if (hitDie(campaign, hero, say, n)) {
    field.value = '';
    return true;
  }
  // Said, and left in the field to be mended.
  if (!dieRefusal(campaign, hero))
    say(`${hero.name}: на этой кости числа от 1 до ${String(diceOf(campaign, hero).sides)}.`);
  return false;
}

/** The presses over what the book keeps for a hero without a phone (`dm/hero-bag.ts`). */
export function pressBag(
  { campaign }: Desk,
  act: string,
  data: DOMStringMap,
  say: (text: string) => void,
): boolean {
  const hero = campaign.heroes.find((x) => x.key === data['hero']);
  if (!hero) return false;
  if (act === 'g-coins') {
    const row = document.querySelector<HTMLElement>('.grimoire .purse-row');
    const field = row?.querySelector<HTMLInputElement>('[name="coins"]');
    const coin = row?.querySelector<HTMLSelectElement>('[name="coin"]')?.value ?? 'gp';
    const n = Math.max(0, Math.min(999_999, Math.round(Number(field?.value ?? 0))));
    if (!field || !n || !isCoin(coin)) {
      field?.focus();
      return false;
    }
    const by = Number(data['by'] ?? 1);
    const have = bagOf(campaign, hero.key).coins[coin] ?? 0;
    const short = COINS.find((x) => x.id === coin)?.short ?? '';
    if (by < 0 && n > have) {
      say(`${hero.name}: в кошельке только ${String(have)} ${short}.`);
      return false;
    }
    const now = countCoins(campaign, hero.key, coin, n * by);
    field.value = '';
    say(`${hero.name}: теперь ${String(now)} ${short}.`);
    write(
      campaign,
      'note',
      `${hero.name}: ${by > 0 ? 'получил' : 'потратил'} ${String(n)} ${short}`,
    );
    return true;
  }
  if (act === 'g-bag-off') {
    takeFromBag(campaign, hero.key, data['id'] ?? '');
    return true;
  }
  if (act === 'g-hitdie') return hitDie(campaign, hero, say);
  void sendBag(campaign.id, hero.key).then((left) => {
    say(
      left
        ? `${hero.name}: телефон не ответил, остальное осталось в книге.`
        : `${hero.name}: всё ушло на телефон.`,
    );
    window.dispatchEvent(new Event('ltw-bag'));
  });
  return false;
}

/** One gift after another; what did not arrive stays in the book. */
async function sendBag(campaign: string, hero: string): Promise<boolean> {
  for (const gift of bagGifts({ id: campaign }, hero)) {
    const came = await sendPersonalGift(tableRoom(campaign), campaign, hero, { ...gift });
    if (came !== 'sent') return true;
    sentFromBag({ id: campaign }, hero, gift);
  }
  return false;
}
