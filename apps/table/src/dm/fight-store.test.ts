import { afterEach, expect, it, vi } from 'vitest';

import type { Campaign } from '../data.ts';
import { current, show, type FightState } from '../link.ts';
import { activeFight, forTv, save } from './fight-store.ts';

vi.mock('../link.ts', () => ({ current: vi.fn(), show: vi.fn() }));
afterEach(() => vi.unstubAllGlobals());

it('only follows background changes for the campaign and encounter currently on the TV', () => {
  vi.stubGlobal('location', new URL('file:///table'));
  const campaign = {
    id: 'lighthouse',
    heroes: [],
    encounters: [{ key: 'dock' }],
  } as unknown as Campaign;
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
  vi.mocked(current).mockReturnValue(null);
  expect(activeFight(campaign, null)?.encounter).toBe('dock');
  save(campaign, { started: true, ended: true, state }, false);
  expect(activeFight(campaign, null)).toBeNull();
});

it('sends only public health marks to a local screen, with no DM or phone details', () => {
  const state: FightState = {
    encounter: 'dock',
    round: 1,
    turn: 0,
    fighters: [
      {
        id: 'finn',
        name: 'Финн',
        x: 1,
        y: 1,
        side: 'party',
        kind: 'hero',
        img: null,
        init: 15,
        hp: 13,
        maxHp: 31,
        temp: 8,
        ac: 15,
        heard: 720,
        manual: true,
        byDm: true,
        saves: { ok: 1, fail: 2 },
      },
    ],
  };
  const sent = forTv(state);
  expect(sent.fighters[0]).toMatchObject({ hp: 1, maxHp: 2, ac: null });
  expect(JSON.stringify(sent)).not.toMatch(/temp|heard|manual|byDm|saves/);
  expect(forTv(sent)).toEqual(sent);
  expect(state.fighters[0]?.hp).toBe(13);
});
