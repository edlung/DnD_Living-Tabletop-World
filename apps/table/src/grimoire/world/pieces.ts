import type { AirKind } from './air.ts';
import type { Vec3, Vec4 } from './vec.ts';

/**
 * What stands on the table, as `tv/setting.ts` says it: flat things (the wood, a board, a map),
 * tall things (figures, the altarpiece, candles) and pictures in the altarpiece's openings. A
 * piece keeps its key from one drawing to the next and walks to its new place.
 */
interface Common {
  readonly k: string;
  /** The picture's address, or '' for a ring. */
  readonly art: string;
  readonly pos: Vec3;
  /** Where the piece comes from when it is laid down. */
  readonly from?: Vec3;
  readonly h: number;
  /** How much the piece shines by itself, 0 to 1. */
  readonly glow?: number;
  readonly z?: number;
  /** How fast it goes to a new place. */
  readonly quick?: number;
}
export interface Flat extends Common {
  readonly kind: 'flat';
  readonly w: number;
  readonly uv?: Vec4;
  readonly turn?: number;
  /** The squares of a board and how deep they are scratched. */
  readonly cells?: readonly [number, number];
  readonly grid?: number;
  /** The square aimed at: x, y. */
  readonly mark?: readonly [number, number];
  /** The colour of a ring of light, drawn in place of a picture. */
  readonly ring?: Vec3;
}
export interface Tall extends Common {
  readonly kind: 'tall';
  /** Which figure it is, for the camera and the die. */
  readonly id?: string;
  /** Carried by a hand from square to square. */
  readonly hop?: boolean;
  /** 2: a figure, 1: a thing with a shadow, 0: only the dark under its foot. */
  readonly shade?: 0 | 1 | 2;
  /** Knocked over. */
  readonly lie?: boolean;
  readonly flip?: boolean;
  /** Seen through while it stands between the eye and the one it looks at: what is left of it. */
  readonly faint?: number;
  /** False: stands straight whatever the eye's height (the altarpiece). */
  readonly lean?: boolean;
  /** Which way its width goes, when it does not simply face the eye. */
  readonly along?: Vec3;
  /** The part of its picture that is shown. */
  readonly uv?: Vec4;
  /** It burns: the lamp of this number stands in its flames. */
  readonly lamp?: number;
  /** A part of the altarpiece: the figures' shadows climb it. */
  readonly altar?: boolean;
  readonly foot?: number;
  /** The height of what it stands on. */
  readonly ground?: number;
}
export interface Panel extends Common {
  readonly kind: 'panel';
  readonly w: number;
  /** Which part of a tall picture is kept: 0 its top, 1 its foot. */
  readonly top?: number;
  /**
   * Between which heights (shares of the panel's own, from its foot) a picture narrower than the
   * opening stands whole; without it such a picture fills the opening and loses its top and its foot.
   */
  readonly whole?: readonly [number, number];
  /** What is seen, soft and dim, behind a whole thing that is cut out of its ground. */
  readonly behind?: string;
  /** The eye goes slowly into the painting and back. */
  readonly alive?: boolean;
  /** Which way its width goes: a wing of the altarpiece is folded. */
  readonly along?: Vec3;
}
export type Piece = Flat | Tall | Panel;

export interface Eye {
  readonly eye: Vec3;
  readonly at: Vec3;
  readonly fov: number;
  readonly soft?: number;
  readonly slow?: number;
  readonly focus?: Vec3;
}
/** What lies low over the wood: its paint, how thick, how high it reaches. */
export interface Mist {
  readonly paint: Vec3;
  readonly much: number;
  readonly high: number;
  /** It only creeps over the wood round a board. */
  readonly low?: boolean;
}
export interface Setting {
  readonly cam: Eye;
  /** Where the eye begins on the first drawing. */
  readonly start?: Eye;
  readonly air: Vec3;
  readonly lights: readonly Vec4[];
  readonly pieces: readonly Piece[];
  /** The colour of the lights. */
  readonly warm?: Vec3;
  /** Soft light round the flames: where, and how wide. */
  readonly halos?: readonly Vec4[];
  /** How much the wood gives back of what stands on it. */
  readonly gloss?: number;
  /** What hangs in the air, how much of it, and its paint. */
  readonly weather?: AirKind;
  readonly much?: number;
  readonly grain?: Vec3 | undefined;
  readonly mist?: Mist | undefined;
  /** How far the altarpiece stands: shadows on the wood end there and climb it. */
  readonly wall?: number;
  /** The board's middle and size on the wood: x, z, width, depth. */
  readonly slab?: Vec4;
  /** The altarpiece's feet, where it is dark: a point of each (x, z) and which way it looks. */
  readonly feet?: readonly Vec4[];
  /** The piece whose painting lights the room, and how much. */
  readonly shines?: readonly [string, number];
  /** 1: the curtain is down. */
  readonly black?: number;
}
