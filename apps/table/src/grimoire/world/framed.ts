import type { Panel } from './pieces.ts';
import type { Vec4 } from './vec.ts';

/**
 * Which part of a picture an opening of the altarpiece shows. A painting fills it, and what does not
 * fit is left behind the carving. A thing's picture is square and the thing stands from its top to its
 * foot: filled so, an umbrella lost its handle and a bell its mouth. Where the panel says how high a
 * whole picture stands, a picture narrower than the opening is shown whole there, in the middle.
 */
export interface Framed {
  /** Left, top, width and height as shares of the picture; past 0 and 1 where the opening is wider. */
  readonly uv: Vec4;
  readonly whole: boolean;
}
/** A picture that would lose less than this share of its height fills the opening all the same. */
const LITTLE = 0.06;

export function framed(
  size: readonly [number, number],
  panel: Pick<Panel, 'w' | 'h' | 'top'> & { readonly whole?: Panel['whole'] | undefined },
): Framed {
  const r = size[0] / size[1];
  const q = panel.w / panel.h;
  if (panel.whole && r / q < 1 - LITTLE) {
    const [foot, head] = panel.whole;
    const tall = head - foot;
    const w = q / (r * tall);
    return { uv: [(1 - w) / 2, 1 - (1 - foot) / tall, w, 1 / tall], whole: true };
  }
  const uv: Vec4 =
    r > q ? [(1 - q / r) / 2, 0, q / r, 1] : [0, (1 - r / q) * (panel.top ?? 0.5), 1, r / q];
  return { uv, whole: false };
}

/**
 * The eye goes a little into a painting and back. From a thing that stands whole it draws back instead
 * and returns: going in, it would lose the edges again.
 */
export function breathed({ uv, whole }: Framed, near: number, drift: number): Vec4 {
  const into = whole ? -near : near;
  return [
    uv[0] + uv[2] * (into / 2 + drift * near * 8),
    uv[1] + (uv[3] * into) / 2,
    uv[2] * (1 - into),
    uv[3] * (1 - into),
  ];
}
