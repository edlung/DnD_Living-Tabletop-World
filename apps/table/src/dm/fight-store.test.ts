import { afterEach, expect, it, vi } from 'vitest';

import type { Campaign } from '../data.ts';
import { current, show, type FightState } from '../link.ts';
import { forTv, save } from './fight-store.ts';

vi.mock('../link.ts', () => ({ current: vi.fn(), show: vi.fn() }));
afterEach(() => vi.unstubAllGlobals());

it('only follows background changes for the campaign and encounter currently on the TV', () => {
  vi.stubGlobal('location', new URL('file:///table'));
  const campaign = { id: 'lighthouse', heroes: [] } as unknown as Campaign;
  const state: FightState = { encounter: 'dock', round: 2, turn: 0, fighters: [] };
  const view = { kind: 'fight' as const, fight: forTv(state) };
  const screen = { campaign: campaign.id, view, seq: 1, call: null };
  vi.mocked(current).mockReturnValue({ ...screen, campaign: 'another-group' });
  save(campaign, { started: true, state }, false);
  expect(show).not.toHaveBeenCalled();

  vi.mocked(current).mockReturnValue({
    ...screen,
    view: { ...view, fight: { ...state, encounter: 'gate' } },
  });
  save(campaign, { started: true, state }, false);
  expect(show).not.toHaveBeenCalled();

  vi.mocked(current).mockReturnValue(screen);
  save(campaign, { started: true, state }, false);
  expect(show).toHaveBeenCalledExactlyOnceWith(campaign.id, view);
});
