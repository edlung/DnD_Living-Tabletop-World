import type { Campaign, Encounter } from '../data.ts';
import type { FightState } from '../link.ts';
import { fieldBody, type RemoteMove } from '../remote/field.ts';
import { relayAvailable, sendTell } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { segment, stepsOf } from './fight-moved.ts';
import { gridOf, isDown, isOut, moveFighter } from './fight-state.ts';

/**
 * The board of the fight to the players' phones after every change, and again every 20 seconds for
 * a phone opened later; «no fight» once when it ends. What it says is what the TV shows
 * (`remote/field.ts`). A player's move comes back to `moveHeard`.
 */
const AGAIN_MS = 20_000;
const SOON_MS = 250;
let last = '';
let timer = 0;
let again = 0;
let say: (() => void) | null = null;

/** Said at once to a phone that has just been opened. */
export const fieldAgain = (): void => {
  say?.();
};

export function tellField(
  campaign: Campaign,
  encounter: Encounter | null,
  state: FightState,
  live: boolean,
  anew = false,
): void {
  if (!relayAvailable() || !encounter) return;
  const acting = state.fighters[state.turn];
  const hero = acting?.kind === 'hero' && !isDown(acting) ? acting : null;
  const body = live
    ? fieldBody(
        state,
        gridOf(encounter),
        campaign.heroes.map((x) => x.key),
        hero ? stepsOf(campaign, encounter, state, hero) : [],
        (f) => (isOut(f) ? 'out' : isDown(f) ? 'down' : null),
        campaign.mine ? encounter.map?.src : undefined,
      )
    : { on: false };
  const said = JSON.stringify(body);
  if (said === last && !anew) return;
  last = said;
  const send = () =>
    void sendTell(tableRoom(campaign.id), {
      v: 1,
      campaign: campaign.id,
      kind: 'field',
      to: null,
      body,
    });
  say = live ? send : null;
  window.clearTimeout(timer);
  window.clearInterval(again);
  timer = window.setTimeout(send, SOON_MS);
  if (live) again = window.setInterval(send, AGAIN_MS);
}

/** The fight after a player's own move, or null: not their turn, or a square out of reach. */
export function moveHeard(
  campaign: Campaign,
  encounter: Encounter,
  state: FightState,
  move: RemoteMove,
): FightState | null {
  const figure = state.fighters[state.turn];
  if (figure?.kind !== 'hero' || (figure.source ?? figure.id) !== move.hero || isDown(figure))
    return null;
  const to = { x: move.x, y: move.y };
  if (!stepsOf(campaign, encounter, state, figure).some((c) => c.x === to.x && c.y === to.y))
    return null;
  const grid = gridOf(encounter);
  return moveFighter(state, grid, figure.id, to.x, to.y, segment(state, encounter, figure, to));
}
