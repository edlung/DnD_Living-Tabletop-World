import type { Face } from '../looks/types.ts';
import type { Look } from '../look.ts';
import type { AirKind } from '../world/air.ts';
import type { Mist } from '../world/pieces.ts';
import type { Vec3 } from '../world/vec.ts';

/**
 * How dark a campaign's room is and what lies over its wood. A gothic table is lit by its candles
 * and little else; a children's tale has a brighter room and only a breath of haze.
 */
const DUSK: Readonly<Record<Face, number>> = {
  gothic: 0.82,
  tale: 1.24,
  legend: 1.08,
  classic: 0.96,
  print: 0.86,
  machine: 0.86,
};
const THICK: Readonly<Record<Face, number>> = {
  gothic: 1,
  tale: 0.6,
  legend: 0.75,
  classic: 0.85,
  print: 0.95,
  machine: 0.85,
};
/** The dark leans to blue: what a lamp does not reach is cold. */
const NIGHT: Vec3 = [0.27, 0.29, 0.37];
const MISTS: Readonly<Record<AirKind, Mist>> = {
  dust: { paint: [0.95, 0.84, 0.7], much: 0.42, high: 3.2 },
  ash: { paint: [0.66, 0.58, 0.54], much: 0.72, high: 3.8 },
  snow: { paint: [0.8, 0.9, 1], much: 0.6, high: 2.8 },
  rain: { paint: [0.62, 0.74, 0.88], much: 0.62, high: 3 },
  petals: { paint: [1, 0.9, 0.8], much: 0.34, high: 2.6 },
  fireflies: { paint: [0.66, 0.84, 0.78], much: 0.6, high: 2.7 },
  sparks: { paint: [0.78, 0.56, 0.44], much: 0.62, high: 3.8 },
  bubbles: { paint: [0.6, 0.92, 0.98], much: 0.44, high: 3.4 },
};
const GOTHIC: Mist = { paint: [0.66, 0.72, 0.86], much: 0.72, high: 3.2 };

/** The light no lamp gives, `k` times as much. */
export function dusk(look: Look, k = 1): Vec3 {
  const by = k * DUSK[look.dress?.face ?? 'gothic'];
  return [NIGHT[0] * by, NIGHT[1] * by, NIGHT[2] * by];
}

/** `low`: only over the wood, where a board or a map has to be read. */
export function mistOf(look: Look, k = 1, low = false): Mist {
  const { dress } = look;
  const mist = dress ? MISTS[dress.air ?? 'dust'] : GOTHIC;
  return {
    ...mist,
    much: mist.much * k * (dress ? THICK[dress.face] : 1),
    ...(low ? { low } : {}),
  };
}
