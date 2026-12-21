import { store } from '../html.ts';
import { rolledBackOffers } from './fight-receipts.ts';
import type { Campaign } from '../data.ts';
import type { FightState } from '../link.ts';
import { HURT_BY_MAX, HURT_MAX, newId } from '../remote/hand.ts';
import { relayAvailable, sendTell } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { hurtsOf } from './fight-hurts.ts';

/**
 * Damage the DM's fight dealt a hero whose hit points the phone keeps goes to that hero's card as
 * the book's word `hurt` (playtest 2026-12-09, finding 3; ADR 0095): the card offers it to the
 * player. Only the web version has the relay; without it the table says the number aloud as before.
 */
export function tellHurt(campaign: Campaign, before: FightState | null, after: FightState): void {
  if (!relayAvailable()) return;
  for (const hurt of hurtsOf(before, after)) {
    void sendTell(tableRoom(campaign.id), {
      v: 1,
      campaign: campaign.id,
      kind: 'hurt',
      to: hurt.hero,
      body: {
        id: hurt.id ?? newId(),
        amount: Math.min(HURT_MAX, hurt.amount),
        ...(hurt.by ? { by: hurt.by.slice(0, HURT_BY_MAX) } : {}),
      },
    });
  }
}

// The relay stores nothing. Keep withdrawn IDs on the DM's device so an offline
// phone can recover even if it saw an offer but missed the cancellation.
function withdraw(campaign: string, to: string, ids: string[]): void {
  if (!ids.length || !relayAvailable()) return;
  void sendTell(tableRoom(campaign), { v: 1, campaign, to, kind: 'withdraw', body: { ids } });
}
const revokedKey = (campaign: string, hero: string) => `withdrawn:${campaign}:${hero}`;
export function retract(campaign: string, before: FightState, now: FightState): string {
  const offers = rolledBackOffers(before, now);
  for (const o of offers) {
    if (o.lost !== undefined) continue;
    const key = revokedKey(campaign, o.hero);
    store.set(key, [...store.get<string[]>(key, []), o.id].slice(-128));
    withdraw(campaign, o.hero, [o.id]);
  }
  return offers
    .map((o) =>
      o.lost === undefined
        ? ` ${o.name}: запрошена отмена, сверьте лист.`
        : o.lost
          ? ` ${o.name}: уже снято ${o.lost}. Согласуйте возврат с игроком.`
          : '',
    )
    .join('');
}
export function checkWithdrawn(campaign: string, hero: string, open: readonly string[]): void {
  if (!open.length) return;
  const revoked = new Set(store.get<string[]>(revokedKey(campaign, hero), []));
  withdraw(
    campaign,
    hero,
    open.filter((id) => revoked.has(id)),
  );
}
