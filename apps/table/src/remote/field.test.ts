import { describe, expect, it } from 'vitest';

import type { Fighter, FightState } from '../link.ts';
import { fieldBody, readField, readMove } from './field.ts';

const fighter = (id: string, more: Partial<Fighter>): Fighter => ({
  id,
  name: id,
  side: 'party',
  img: 'img/secret.webp',
  x: 1,
  y: 2,
  init: 12,
  hp: 7,
  maxHp: 21,
  ac: 15,
  kind: 'hero',
  ...more,
});
const state: FightState = {
  encounter: 'dock-keepers',
  round: 2,
  turn: 0,
  fighters: [
    fighter('finn', { name: 'Финн Меднолист' }),
    fighter('keeper', { name: 'Смотритель', side: 'hostile', kind: 'foe', x: 5, y: 3 }),
    fighter('helper', { name: 'Помощник', side: 'hostile', kind: 'foe', x: 6, y: 3, hp: 0 }),
  ],
};
const body = fieldBody(
  state,
  [14, 12],
  ['finn'],
  [
    { x: 2, y: 2 },
    { x: 11, y: 10 },
  ],
  (f) => (f.hp === 0 ? 'down' : null),
);

describe('the board on the players’ phones', () => {
  it('tells who stands where and where the acting hero can go', () => {
    const field = readField(JSON.parse(JSON.stringify(body)) as Record<string, unknown>);
    expect(field).toMatchObject({ fight: 'dock-keepers', w: 14, h: 12, at: 'finn' });
    expect(field?.reach).toEqual([
      [2, 2],
      [11, 10],
    ]);
    expect(field?.figures.map((f) => [f.name, f.side, f.down])).toEqual([
      ['Финн Меднолист', 'party', false],
      ['Смотритель', 'hostile', false],
      ['Помощник', 'hostile', true],
    ]);
  });

  it('carries no hit points, armour class, initiative or picture', () => {
    const said = JSON.stringify(body);
    for (const secret of ['21', '15', '12,"', 'webp', 'hp', 'ac"'])
      expect(said).not.toContain(secret);
  });

  it('is not read from what is broken or when no fight goes on', () => {
    expect(readField({ on: false })).toBeNull();
    expect(readField({ ...body, grid: [14] })).toBeNull();
    expect(readField({ ...body, who: [['x', 'z', 1, 1, 'k', 1, 0]] })).toBeNull();
    expect(readField({ ...body, reach: 'a' })).toBeNull();
  });

  it('takes a move only from a hero of the book and to a whole square', () => {
    const move = { v: 1, campaign: 'lighthouse', hero: 'finn', fight: 'dock-keepers', x: 2, y: 2 };
    expect(readMove(move, 'lighthouse', ['finn'])).toEqual(move);
    expect(readMove({ ...move, hero: 'keeper' }, 'lighthouse', ['finn'])).toBeNull();
    expect(readMove({ ...move, x: 2.5 }, 'lighthouse', ['finn'])).toBeNull();
    expect(readMove(move, 'moon-pearl', ['finn'])).toBeNull();
  });
});
