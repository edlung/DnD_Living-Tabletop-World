import { thingOf, type Campaign } from '../../data.ts';
import { fightOf } from '../../dm/own-fight.ts';
import type { Fighter, FightState, TvView } from '../../link.ts';
import { lampOf } from '../dress.ts';
import { art, type Look } from '../look.ts';
import type { Eye, Piece, Setting, Tall } from '../world/pieces.ts';
import type { Vec3, Vec4 } from '../world/vec.ts';
import { dusk, mistOf } from './air.ts';
import { altarLight, altarpiece } from './altar.ts';
import { FAR } from './fold.ts';
import { boardOf, eyeAmong, eyeOver, fallen, fighterArt, LIFT, MIDDLE_Z } from './board.ts';
import { TURN } from './deeds.ts';
import { ranks } from './ranks.ts';
import { gazes, turnedOver } from '../facing.ts';

/**
 * From what the book sends to the TV (`TvView`) to what stands on the table and where the eye is.
 * Nothing here knows more than the TV does: no difficulty, no secret, no number of hit points.
 */
/** What the table has seen since this place was opened: the screen's own memory. */
export interface Memory {
  readonly place: string | null;
  /** Everyone who came to the table here, oldest first. */
  readonly guests: readonly string[];
  /** The face in the left wing. */
  readonly face: string | null;
  /** The painting that stands in the middle. */
  readonly painting: string | null;
  /** The thing in the right wing. */
  readonly found: string | null;
  /** The thing looked at now: it fills the middle, and the wing keeps it after. */
  readonly near: string | null;
}
export const NOTHING: Memory = {
  place: null,
  guests: [],
  face: null,
  painting: null,
  found: null,
  near: null,
};

export interface Moment {
  /** The hero whose player throws: the eye comes down to the figure. */
  readonly who: string | null;
  /** The painting fills the glass. */
  readonly close: boolean;
  /** In a fight: those the eye comes down to, the one who acts first. */
  readonly shot?: readonly string[];
}

// ---- Where the eye stands ----
const SCENE: Eye = { eye: [0, 7.0, 10.9], at: [0, 3.12, FAR], fov: 33 };
const CLOSE: Eye = { eye: [0, 5.1, 3.0], at: [0, 4.98, FAR], fov: 32, soft: 0 };
/**
 * The two trees of candles; a low lamp before the party that throws their shadows up on the carving;
 * and a soft light over the shoulder of the one who looks, which throws none.
 */
const CANDLES: readonly Vec4[] = [
  [-6.6, 4.2, -1.6, 3.1],
  [6.6, 4.2, -1.6, 3.1],
  [-5.2, 3.1, 2.2, 3.4],
  [1.5, 6.5, 6.5, 3.4],
  [0, 6.5, 3, 0],
];

type Life = Pick<
  Setting,
  'gloss' | 'weather' | 'much' | 'grain' | 'warm' | 'mist' | 'wall' | 'feet' | 'shines' | 'slab'
>;
const life = (look: Look, more: Life = {}): Life => {
  const dress = look.dress;
  return {
    gloss: 0.5,
    weather: dress?.air ?? 'dust',
    mist: mistOf(look),
    ...altarLight(look),
    ...(dress?.much === undefined ? {} : { much: dress.much }),
    ...(dress?.grain ? { grain: dress.grain } : {}),
    ...(dress ? { warm: lampOf(dress) } : {}),
    ...more,
  };
};

/** The party on the left of the altarpiece, in two loose rows whatever its number. */
export function heroSpot(i: number, count: number): Vec3 {
  const step = count <= 4 ? 1.22 : 3.9 / Math.max(1, count - 1);
  return [-2.55 - i * step, 0, i % 2 ? -2.0 : -1.35];
}
const GUESTS: readonly Vec3[] = [
  [3.2, 0, -1.5],
  [4.8, 0, -1.9],
  [6.0, 0, -1.4],
];

const figure = (k: string, id: string, picture: string, pos: Vec3, h: number): Tall => ({
  k,
  id,
  kind: 'tall',
  art: picture,
  pos,
  h,
  hop: true,
  shade: 2,
});
const thing = (
  k: string,
  picture: string,
  pos: Vec3,
  h: number,
  more: Partial<Tall> = {},
): Tall => ({
  k,
  kind: 'tall',
  art: picture,
  pos,
  h,
  shade: 1,
  glow: 0.12,
  ...more,
});

function scene(
  campaign: Campaign,
  look: Look,
  view: TvView,
  memory: Memory,
  moment: Moment,
): Setting {
  const pieces = altarpiece(look, view, memory);
  let lights = CANDLES;
  const heroes = campaign.heroes;
  const spots = new Map(heroes.map((hero, i) => [hero.key, heroSpot(i, heroes.length)]));
  for (const hero of heroes) {
    const at = spots.get(hero.key);
    const picture = look.figure(hero.key);
    if (at && picture)
      pieces.push({
        ...figure(`m-${hero.key}`, hero.key, picture, at, look.tall(hero.key)),
        // The party on the left and whoever comes to them on the right look at each other.
        flip: turnedOver(picture, 1),
        from: [at[0], 2.4, at[2]],
      });
  }
  memory.guests.slice(-GUESTS.length).forEach((key, i) => {
    const picture = look.figure(key);
    const at = GUESTS[i];
    if (picture && at)
      pieces.push({
        ...figure(`g-${key}`, key, picture, at, look.tall(key)),
        flip: turnedOver(picture, -1),
        from: [at[0] + 3, 1.8, at[2]],
      });
  });
  const spot = moment.who ? spots.get(moment.who) : undefined;
  if (spot) {
    // The one who throws steps out of the row, and the eye comes down to them.
    const at: Vec3 = [spot[0] + 0.3, 0, spot[2] + 1.7];
    // A lamp behind their shoulder: the shadow falls towards the eye.
    lights = CANDLES.map((l, i): Vec4 =>
      i === 2
        ? [at[0] - 2.4, 4.6, at[2] - 2.6, 4.8]
        : i === 3
          ? [at[0] + 2.2, 4.2, at[2] + 5, 3.4]
          : l,
    );
    return {
      cam: {
        eye: [at[0] + 1.9, 2.5, at[2] + 6],
        at: [at[0] + 1.5, 1.05, at[2]],
        fov: 31,
        focus: at,
        soft: 1.5,
      },
      start: CLOSE,
      air: dusk(look, 0.7),
      lights,
      ...life(look),
      pieces: pieces.map((p) => (p.k === `m-${moment.who ?? ''}` ? { ...p, pos: at } : p)),
    };
  }
  const close = moment.close || view.kind === 'cover' || view.kind === 'title';
  return {
    start: CLOSE,
    cam: close ? CLOSE : SCENE,
    air: dusk(look),
    lights,
    pieces,
    ...life(look),
  };
}

// ---- The board ----
function fight(
  campaign: Campaign,
  look: Look,
  state: FightState,
  memory: Memory,
  shot: readonly string[],
): Setting {
  const encounter = fightOf(campaign, state.encounter);
  const board = boardOf(encounter);
  const [w, h] = [board.cols * board.unit, board.rows * board.unit];
  const now = state.fighters[state.turn];
  const [edgeX, farZ, nearZ] = [w / 2 + 0.9, MIDDLE_Z - h / 2, MIDDLE_Z + h / 2];
  // A long narrow board leaves the wood before it free: the lamp and the find stand there.
  const strip = h < w * 0.42;
  const pieces: Piece[] = [
    ...altarpiece(look, { kind: 'fight', fight: state }, memory),
    {
      k: 'board',
      kind: 'flat',
      art: encounter?.map?.src ?? art('velvet'),
      pos: [0, LIFT, MIDDLE_Z],
      from: [0, LIFT, 15],
      w,
      h,
      z: 2,
      grid: 0.85,
      cells: [board.cols, board.rows],
      quick: 3,
    },
    {
      k: 'edge',
      kind: 'tall',
      art: art('edge'),
      pos: [0, 0, MIDDLE_Z + h / 2 + 0.02],
      from: [0, 0, 19],
      h: 0.2 * (w / 14),
      lean: false,
      foot: 0,
      quick: 3,
    },
    // Candles and small things lie round the board.
    thing('s1', look.thing(2), [-w / 2 + 0.7, LIFT, farZ - 0.1], 1.9, { ground: LIFT }),
    thing('s2', look.thing(3), [w / 2 - 0.7, LIFT, farZ - 0.1], 1.8, { ground: LIFT }),
    ...(strip
      ? [
          thing('s3', look.thing(4), [w * 0.33, 0, nearZ + 1.7], 1.75),
          thing('s4', look.thing(1), [-w * 0.34, 0, nearZ + 1.5], 1.9, { lamp: -1 }),
        ]
      : [
          thing('s3', look.thing(4), [edgeX, 0, MIDDLE_Z + 2.4], 1.3),
          thing('s4', look.thing(1), [-edgeX, 0, MIDDLE_Z + 2.6], 1.5, { lamp: -1 }),
        ]),
    ...(look.dress ? [] : [thing('s5', art('l-tower'), [edgeX + 0.3, 0, MIDDLE_Z - 1.2], 3.2)]),
    thing('s6', look.thing(5), [-edgeX, 0, MIDDLE_Z - 0.4], 1.4),
  ];
  const standing = state.fighters.filter((f) => !fallen(f));
  const aside = ranks(standing);
  const lies = (f: Fighter): boolean =>
    fallen(f) || (f.conditions ?? []).some((c) => c.id === 'prone');
  /** Whoever stands right before a lying one would cover them on the glass: they lie a little aside. */
  const covered = (f: Fighter): number => {
    const over = standing.find(
      (x) => x.id !== f.id && !lies(x) && Math.abs(x.x - f.x) < 1 && x.y >= f.y && x.y - f.y <= 1,
    );
    return over ? (f.x + 1 < board.cols ? 0.55 : -0.55) : 0;
  };
  const spot = (f: Fighter): number => f.x + (lies(f) ? covered(f) : (aside.get(f.id) ?? 0));
  if (now) {
    // Whoever stands a little aside in a crowd has the light under their own feet.
    const at = board.at(spot(now), now.y);
    pieces.push({
      k: 'ring',
      kind: 'flat',
      art: '',
      ring: TURN[now.side],
      pos: [at[0], LIFT + 0.02, at[2]],
      w: board.unit * 1.8,
      h: board.unit * 1.8,
      z: 5,
      quick: 7,
    });
  }
  const near = eyeAmong(board, state.fighters, shot);
  const watched = near
    ? state.fighters.filter((f) => shot.includes(f.id)).map((f) => board.at(f.x, f.y))
    : [];
  /** Between the eye and someone it came down to. */
  const hides = (f: Fighter): boolean => {
    const at = board.at(f.x, f.y);
    return (
      !shot.includes(f.id) &&
      watched.some((p) => at[2] > p[2] + 0.1 && at[2] < p[2] + 5 && Math.abs(at[0] - p[0]) < 1.5)
    );
  };
  const to = gazes(
    standing.map((f) => ({ ...f, x: spot(f) })),
    board.cols,
    shot,
  );
  for (const f of state.fighters) {
    const picture = fighterArt(campaign, look, f);
    if (!picture) continue;
    const party = f.side === 'party';
    pieces.push({
      ...figure(
        `m-${f.id}`,
        f.id,
        picture,
        board.at(spot(f), f.y),
        (party ? look.tall(f.source ?? f.id) * 0.84 : 1.9) * Math.max(0.78, board.unit),
      ),
      ground: LIFT,
      // Knocked down is lying down, whoever still has the strength to stand up.
      lie: lies(f),
      flip: turnedOver(picture, to.get(f.id) ?? 0),
      ...(hides(f) ? { faint: 0.2 } : {}),
    });
  }
  return {
    cam: near ?? eyeOver(board, state.fighters),
    start: CLOSE,
    air: dusk(look, 1.05),
    // High enough for a figure's shadow to lie within a few squares of it.
    lights: [
      [-7.4, 5.2, -2.4, 3.2],
      [7.4, 5.2, -2.4, 3.2],
      [-9, 10.5, -6, 21],
      [2.5, 8, 9, 3.4],
      [8.4, 2.6, 4.2, 1.2],
    ],
    pieces,
    ...life(look, {
      gloss: 0.3,
      much: 0.6,
      mist: mistOf(look, 1.1, true),
      slab: [0, MIDDLE_Z, w, h],
    }),
  };
}

// ---- A map laid on the wood ----
export const MAP_Z = 1.2;
export function mapSize(shape: number): readonly [number, number] {
  const w = Math.min(14.4, 8.8 * shape);
  return [w, w / shape];
}
/** The eye over the wood: a map lies there, or nothing yet but the cards the glass is laid with. */
function overTheWood(look: Look, src: string | null, shape: number, memory: Memory): Setting {
  const [w, h] = mapSize(shape);
  return {
    cam: { eye: [0, 12.2, 8.6], at: [0, 0, MAP_Z + 0.2], fov: 33, soft: 0.2, slow: 2 },
    start: CLOSE,
    air: dusk(look, 1.5),
    lights: [
      [-7, 4.6, -1.6, 2.6],
      [7, 4.6, -1.6, 2.6],
      [0, 6.5, 6, 2.4],
      [0, 6, 3, 0],
      [0, 6, 3, 0],
    ],
    ...life(look, { gloss: 0.3, much: 0.5, mist: mistOf(look, 0.8, true) }),
    pieces: [
      ...altarpiece(look, { kind: 'map', here: null }, memory),
      ...(src
        ? [
            {
              k: 'map',
              kind: 'flat',
              art: src,
              pos: [0, 0.03, MAP_Z],
              from: [0, 0.03, 14],
              w,
              h,
              turn: -0.012,
              z: 3,
              glow: 0.5,
              quick: 3,
            } satisfies Piece,
          ]
        : []),
      thing('s3', look.thing(4), [w / 2 + 0.9, 0, 3.4], 1.3),
      thing('s4', look.thing(1), [-w / 2 - 0.9, 0, 3.4], 1.5, { lamp: -1 }),
    ],
  };
}

export function settingOf(
  campaign: Campaign,
  look: Look,
  view: TvView,
  memory: Memory,
  moment: Moment,
  /** The world map's width to its height, once its picture is known. */
  mapShape: number,
): Setting {
  if (view.kind === 'fight') return fight(campaign, look, view.fight, memory, moment.shot ?? []);
  if (view.kind === 'map' && campaign.worldMap)
    return overTheWood(look, campaign.worldMap.src, mapShape, memory);
  if (view.kind === 'seats') return overTheWood(look, null, 1.5, memory);
  const setting = scene(campaign, look, view, memory, moment);
  return view.kind === 'black' ? { ...setting, black: 1 } : setting;
}

/** What the table remembers after a view: who came, what was found, what is painted. */
export function remember(campaign: Campaign, look: Look, was: Memory, view: TvView): Memory {
  switch (view.kind) {
    case 'cover':
    case 'seats':
      return { ...NOTHING, painting: look.cover() };
    case 'title': {
      const chapter = campaign.chapters.find((c) => c.number === view.chapter);
      return { ...NOTHING, place: chapter?.place ?? null, painting: look.opening(chapter) };
    }
    case 'scene': {
      const painting = look.plate(view.plate) ?? look.place(view.place);
      return was.place === view.place
        ? { ...was, painting }
        : { ...NOTHING, place: view.place, painting };
    }
    case 'portrait': {
      const hero = campaign.heroes.some((x) => x.key === view.person);
      return {
        ...was,
        face: view.person,
        guests: hero
          ? was.guests
          : [...was.guests.filter((key) => key !== view.person), view.person],
      };
    }
    case 'item': {
      const thing = thingOf(campaign, view.item);
      return thing?.src ? { ...was, found: thing.src, near: thing.src } : { ...was, near: null };
    }
    default:
      return was;
  }
}
