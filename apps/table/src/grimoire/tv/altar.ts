import type { TvView } from '../../link.ts';
import { TRIPTYCH, type Hole, type Look } from '../look.ts';
import type { Panel, Piece, Setting, Tall } from '../world/pieces.ts';
import type { Vec3, Vec4 } from '../world/vec.ts';
import { FAR, folded, WIDE } from './fold.ts';
import { OVER, roomIn, UNDER } from './opening.ts';
import type { Memory } from './setting.ts';

/**
 * The altarpiece at the far side of the wood. It stands as such things do: the middle straight, the
 * wings folded a little towards the table, the paintings deep in their frame. Its picture is one;
 * it is bent where the wings are hinged.
 */
const HIGH = WIDE / TRIPTYCH.shape;
/** How deep the paintings lie behind the carving. */
const DEEP = 0.2;

/** The hinges lie between a wing's opening and the middle one. */
const hinges = ([left, middle, right]: readonly [Hole, Hole, Hole]): readonly [number, number] => [
  (left[2] + middle[0]) / 2,
  (middle[2] + right[0]) / 2,
];

const thing = (k: string, picture: string, pos: Vec3, h: number, more: Partial<Tall>): Tall => ({
  k,
  kind: 'tall',
  art: picture,
  pos,
  h,
  shade: 1,
  glow: 0.12,
  ...more,
});

/** The wood and the altarpiece at its far side: always there. */
export function altarpiece(look: Look, view: TvView, memory: Memory): Piece[] {
  const cover = look.cover();
  const painting = view.kind === 'cover' ? cover : (memory.painting ?? cover);
  // A thing looked at fills the middle; when the story goes on, the right wing keeps it.
  const near = view.kind === 'item' ? memory.near : null;
  const middle = near ?? painting;
  const found = near ? null : memory.found;
  const face = memory.face ? look.portrait(memory.face) : null;
  const openings = look.openings();
  const [left, center, right] = openings;
  const [from, to] = hinges(openings);
  const wings = look.wings(painting);
  // A thing's picture is square: it stands whole under the arch, not cut to the opening's shape.
  const held: Partial<Panel> = near
    ? {
        whole: roomIn((center[3] - center[1]) * HIGH),
        ...(painting ? { behind: painting } : {}),
      }
    : {};
  const panel = (k: string, hole: Hole, picture: string, more: Partial<Panel>): Panel => {
    const place = folded((hole[0] + hole[2]) / 2, from, to);
    const [x, , z] = place.at;
    return {
      k,
      kind: 'panel',
      art: picture,
      pos: [
        x - place.out[0] * DEEP,
        (1 - hole[3]) * HIGH - UNDER,
        // Behind the carving, whichever wing it is in.
        Math.min(z - place.out[2] * DEEP, z - 0.01),
      ],
      w: (hole[2] - hole[0]) * WIDE + 0.36,
      h: (hole[3] - hole[1]) * HIGH + OVER,
      along: place.along,
      ...more,
    };
  };
  // The parts lie a hair over each other, or the wood would be seen through the fold.
  const carving = (k: string, start: number, end: number): Tall => {
    const [a, b] = [Math.max(0, start - 0.001), Math.min(1, end + 0.001)];
    const place = folded((a + b) / 2, from, to);
    return {
      k,
      kind: 'tall',
      art: look.piece('trip'),
      pos: place.at,
      h: HIGH,
      uv: [a, 0, b - a, 1],
      along: place.along,
      lean: false,
      foot: 0,
      altar: true,
      glow: 0.03,
      z: 1,
    };
  };
  return [
    {
      k: 'table',
      kind: 'flat',
      art: look.piece('table'),
      pos: [0, 0, 0],
      w: 40,
      h: 30,
      uv: [0, 0, 2.5, 2.8],
      z: -9,
    },
    ...(middle ? [panel('middle', center, middle, { glow: 0.78, alive: true, ...held })] : []),
    panel('wing', left, wings[0], { glow: 0.24, top: 0.12 }),
    ...(face ? [panel('left', left, face, { glow: 0.56, top: 0.12, z: 0.5 })] : []),
    panel('right', right, found ?? wings[1], { glow: found ? 0.55 : 0.24 }),
    carving('altar-l', 0, from),
    carving('altar', from, to),
    carving('altar-r', to, 1),
    thing('tree-l', look.thing(0), [-7.05, 0, -2.6], 4.9, { shade: 0, lamp: 0 }),
    thing('tree-r', look.thing(0), [7.05, 0, -2.6], 4.9, {
      flip: true,
      shade: 0,
      lamp: 1,
    }),
  ];
}

/** What the altarpiece is to the light: where the shadows climb, and where it is dark at its foot. */
export function altarLight(look: Look): Pick<Setting, 'wall' | 'feet' | 'shines'> {
  const [from, to] = hinges(look.openings());
  const foot = (x: number): Vec4 => {
    const { at, out } = folded(x, from, to);
    return [at[0], at[2], out[0], out[2]];
  };
  return {
    wall: FAR,
    feet: [foot(0), foot(0.5), foot(1)],
    shines: ['middle', 1],
  };
}
