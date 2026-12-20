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
