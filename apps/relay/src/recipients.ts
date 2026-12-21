import type { Listener, RelayEvent } from './hub.ts';

/** Routing inside one trusted room. A sheet identifies its seat, not a person's identity. */
export interface Seat {
  readonly campaign: string;
  readonly hero: string;
}

const key = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 80 && value.trim().length > 0;

/** A legacy card with no seat receives public announcements only. Never broaden a partial seat. */
export function readSeat(params: URLSearchParams): Seat | null | undefined {
  const campaigns = params.getAll('campaign'),
    heroes = params.getAll('hero');
  if (!campaigns.length && !heroes.length) return null;
  const [campaign] = campaigns,
    [hero] = heroes;
  if (campaigns.length !== 1 || heroes.length !== 1 || !key(campaign) || !key(hero))
    return undefined;
  return { campaign, hero };
}

interface Delivery {
  readonly listeners: readonly Listener[];
  readonly ambiguous?: true;
}

/** Use the checked, re-encoded envelope. Decide before sending even the first byte of a gift. */
export function recipients(
  listeners: readonly Listener[],
  event: RelayEvent,
  data: string,
): Delivery {
  if (event !== 'tell' && event !== 'restore' && event !== 'conditions' && event !== 'table')
    return { listeners };
  const envelope = JSON.parse(data) as Record<string, unknown>;
  const campaign = envelope['campaign'];
  const to = event === 'restore' ? envelope['hero'] : event === 'tell' ? envelope['to'] : null;
  if (!key(campaign) || (to !== null && !key(to)) || (event === 'restore' && to === null))
    return { listeners: [] };
  const matching = listeners.filter(({ seat }) =>
    seat ? seat.campaign === campaign && (to === null || seat.hero === to) : to === null,
  );
  if (event === 'tell' && envelope['kind'] === 'gift' && to !== null && matching.length > 1)
    return { listeners: [], ambiguous: true };
  return { listeners: matching };
}
