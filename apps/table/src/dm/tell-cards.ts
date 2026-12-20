import type { Campaign } from '../data.ts';
import type { FightState } from '../link.ts';
import type { HeroConditions, RemoteConditions } from '../remote/conditions.ts';
import { relayAvailable, sendConditions } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';

/**
 * The heroes' conditions from the DM's fight to the players' phones (offline Stage 1400, ADR 0084):
 * after a change of a fight (a moment after the last one, as one message for the book's heroes),
 * again every 30 seconds while a hero has any (a phone opened later hears them too), and once more
 * empty when the fight ends or is put away. Only the web version has the relay.
 */
const AGAIN_MS = 30_000;
const SOON_MS = 400;

let last = '';
let timer = 0;
let again = 0;
let pending: { readonly campaign: Campaign; readonly message: RemoteConditions } | null = null;

export function heroConditions(campaign: Campaign, state: FightState | null): HeroConditions[] {
  return campaign.heroes.map((hero) => {
    const f = state?.fighters.find((x) => x.kind === 'hero' && (x.source ?? x.id) === hero.key);
    return {
      hero: hero.key,
      conditions: (f?.conditions ?? []).map((c) => ({ id: c.id, rounds: c.rounds })),
      concentrating: f?.concentrating === true,
    };
  });
}

const anything = (message: RemoteConditions): boolean =>
  message.heroes.some((h) => h.conditions.length > 0 || h.concentrating);

function send(): void {
  if (!pending) return;
  const { campaign, message } = pending;
  void sendConditions(tableRoom(campaign.id), message);
  window.clearInterval(again);
  again = anything(message) ? window.setInterval(send, AGAIN_MS) : 0;
}

/** A fight was kept: its heroes' conditions go to the cards, or none when it is over. */
export function tellCards(campaign: Campaign, state: FightState, live: boolean): void {
  if (!relayAvailable()) return;
  const message: RemoteConditions = {
    v: 1,
    campaign: campaign.id,
    heroes: heroConditions(campaign, live ? state : null),
  };
  const text = JSON.stringify(message);
  if (text === last) return;
  last = text;
  pending = { campaign, message };
  window.clearTimeout(timer);
  timer = window.setTimeout(send, SOON_MS);
}
