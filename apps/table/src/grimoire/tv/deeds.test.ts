import { describe, expect, it } from 'vitest';
import type { Fighter, FightState } from '../../link.ts';
import { deedsOf } from './deeds.ts';

const one = (id: string, side: Fighter['side'], more: Partial<Fighter> = {}): Fighter => ({
  ...{ id, name: id, side, img: null, x: 0, y: 0, init: 1, hp: 2, maxHp: 2, ac: null },
  ...more,
});
const fight = (more: Partial<FightState> = {}, ...changed: Fighter[]): FightState => {
  const fighters = [one('finn', 'party'), one('gull', 'hostile'), one('rat', 'hostile')];
  return {
    ...{ encounter: 'dock', round: 1, turn: 0, event: null },
    fighters: fighters.map((f) => changed.find((x) => x.id === f.id) ?? f),
    ...more,
  };
};
const said = (was: FightState | null, now: FightState) =>
  deedsOf(was, now).map((x) => `${x.kind} ${x.at}${x.by ? ` by ${x.by}` : ''}`);

describe('what a fight looks like on the board', () => {
  it('a blow is seen from whom it comes, also where nobody is hurt more than before', () => {
    const struck = { n: 1001, last: [{ at: 'gull', by: 'finn' }] };
    expect(said(fight(), fight({ struck }))).toEqual(['blow m-gull by m-finn']);
    expect(said(fight({ struck }), fight({ struck }))).toEqual([]);
  });

  it('a wound told by a phone, a healing and a spell are seen too', () => {
    const hurt = one('finn', 'party', { hp: 1 });
    expect(said(fight(), fight({}, hurt))).toEqual(['blow m-finn']);
    expect(said(fight({}, hurt), fight())).toEqual(['mend m-finn']);
    expect(said(fight(), fight({ event: 'finn восстанавливает 4 хита' }))).toEqual(['mend m-finn']);
    const held = one('rat', 'hostile', { conditions: [{ id: 'restrained', rounds: 1 }] });
    expect(said(fight(), fight({}, held))).toEqual(['spell m-rat']);
    const down = one('rat', 'hostile', { conditions: [{ id: 'prone', rounds: null }] });
    expect(said(fight(), fight({}, down))).toEqual([]);
  });

  it('the next turn lights up; a fight just opened does not', () => {
    expect(said(fight(), fight({ turn: 1 }))).toEqual(['turn m-gull']);
    expect(said(null, fight({ turn: 1 }))).toEqual([]);
    expect(said(fight(), fight({ encounter: 'mill', turn: 1 }))).toEqual([]);
  });
});
