import type { Campaign } from '../data.ts';
import type { FightState } from '../link.ts';
import { relayAvailable, sendTell } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { NO_TURN, turnOf, type RemoteTurn } from '../remote/turn.ts';
import { isOut } from './fight-state.ts';

/**
 * Whose turn it is, from the DM's fight to the players' phones (offline Stage 1550, ADR 0095):
 * after a change of the turn (a moment after the last one), again every 20 seconds while the fight
 * goes on — a phone opened later, or one that slept, hears it too — and once «no fight» when it
 * ends or is put away. Only the web version has the relay.
 */
const AGAIN_MS = 20_000;
const SOON_MS = 300;

let last = '';
let timer = 0;
let again = 0;
let pending: { readonly campaign: Campaign; readonly turn: RemoteTurn } | null = null;

function send(): void {
  if (!pending) return;
  const { campaign, turn } = pending;
  void sendTell(tableRoom(campaign.id), {
    v: 1,
    campaign: campaign.id,
    kind: 'turn',
    to: null,
    body: { ...turn },
  });
  window.clearInterval(again);
  again = turn.on ? window.setInterval(send, AGAIN_MS) : 0;
}

/** A fight was kept: its turn goes to the cards, or «no fight» when it is over. */
export function tellTurn(campaign: Campaign, state: FightState, live: boolean): void {
  if (!relayAvailable()) return;
  const turn = live
    ? turnOf(
        state,
        campaign.heroes.map((hero) => hero.key),
        (index) => isOut(state.fighters[index]),
      )
    : NO_TURN;
  const text = JSON.stringify(turn);
  if (text === last) return;
  last = text;
  pending = { campaign, turn };
  window.clearTimeout(timer);
  timer = window.setTimeout(send, SOON_MS);
}
