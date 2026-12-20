import { Quaternion, Vector3 } from 'three';

import {
  dieMesh,
  landOn,
  rotate,
  simulate,
  solidOf,
  topSlot,
  type DieKind,
  type Simulation,
  type Solid,
  type Wall,
} from '@ltw/dice';

import { faceCanvases, type Palette } from './faces.ts';
import { createView, type Bounds } from './view.ts';

/**
 * One die thrown across its own stage, as Astra's player sheet does it
 * (`docs/design/lighthouse-shelf/dice-3d/stage.js` and `geometry.js`): the product's physics plans
 * the throw from the left toward the right, the plan that lands flat after a good run is kept, and
 * the die's labels are set by the product's one swap (`landing.ts`) so the face that ends on top
 * shows the value — for every kind of die, the d4's corners included.
 */
export interface DieSpec {
  readonly kind: DieKind;
  /** The label that must end on top (a d10 shows 0 for 10; a tens die its digit). */
  readonly label: number;
  readonly tens: boolean;
}

interface Plan {
  readonly path: Simulation;
  readonly unit: number;
  readonly top: number;
}

/** A die at rest lies on a face: how nearly one face's normal points straight down. */
function flatness(solid: Solid, rotation: readonly [number, number, number, number]): number {
  return Math.max(...solid.normals.map((normal) => -rotate(rotation, normal)[1]));
}

function planThrow(
  solid: Solid,
  bounds: Bounds,
  from: { x: number; z: number },
  toward: { x: number; z: number },
  random: () => number,
): Plan {
  const { width: w, depth: d, radius } = bounds;
  const clamp = (n: number, limit: number) => Math.min(limit, Math.max(-limit, n));
  const x = clamp(from.x, w / 2 - radius - 0.6);
  const z = clamp(from.z, d / 2 - radius - 0.6);
  const dx = toward.x - x;
  const dz = toward.z - z;
  const distance = Math.hypot(dx, dz) || 1;
  // A long sweep covers more ground per physics unit.
  const unit = 1 - 0.25 * Math.min(1, distance / (w * 0.66));
  const walls: Wall[] = [
    { x: (-w * unit) / 2, z: 0, nx: 1, nz: 0 },
    { x: (w * unit) / 2, z: 0, nx: -1, nz: 0 },
    { x: 0, z: (-d * unit) / 2, nx: 0, nz: 1 },
    { x: 0, z: (d * unit) / 2, nx: 0, nz: -1 },
  ];
  const start = { x: x * unit, z: z * unit, towardX: toward.x * unit, towardZ: toward.z * unit };
  const room = (coordinate: number, delta: number, span: number) =>
    delta === 0
      ? Infinity
      : ((Math.sign(delta) * (span / 2 - radius) - coordinate) * distance) / delta;
  const run = Math.min(distance * 0.58, w * 0.39, 0.7 * room(x, dx, w), 0.7 * room(z, dz, d));
  let best: Simulation | null = null;
  let score = -Infinity;
  // Keep a flat landing and enough travel toward the far side.
  for (let i = 0; i < 6; i++) {
    const trial = simulate([{ kind: solid.kind, size: radius * unit }], walls, start, random);
    const rotation = trial.finalRotations[0] ?? ([0, 0, 0, 1] as const);
    const origin = trial.frames[0]?.positions ?? new Float32Array(3);
    const travel = Math.max(
      ...trial.frames.map(
        ({ positions: p }) =>
          (((p[0] ?? 0) - (origin[0] ?? 0)) * dx + ((p[2] ?? 0) - (origin[2] ?? 0)) * dz) /
          (unit * distance),
      ),
    );
    const flat = flatness(solid, rotation) > 0.993;
    const value = (flat ? 1000 : 0) + travel;
    if (value > score) {
      best = trial;
      score = value;
    }
    if (flat && travel >= run) break;
  }
  const path = best ?? simulate([{ kind: solid.kind, size: radius * unit }], walls, start, random);
  return { path, unit, top: topSlot(solid, path.finalRotations[0] ?? [0, 0, 0, 1]) };
}

export interface Thrown {
  /** Every bounce, for the sound: seconds from the start, speed, where across (−1 to 1). */
  readonly hits: readonly { time: number; speed: number; pan: number; withDie: boolean }[];
  /** Plays the throw; resolves when the die is at rest (at once with reduced motion). */
  play(reduced: boolean): Promise<void>;
  dispose(): void;
}

/** Prepares a die on `surface` (a `.dice-stage`): the plan, the painted faces, the view. */
export async function prepareThrow(
  surface: HTMLElement,
  die: DieSpec,
  palette: Palette,
  random: () => number,
): Promise<Thrown | null> {
  const solid = solidOf(die.kind);
  const aspect = surface.clientWidth / Math.max(surface.clientHeight, 1);
  const bounds: Bounds = {
    width: Math.max(11, Math.min(24, aspect * 10.5)),
    depth: 9.4,
    radius: 1.4,
  };
  const from = { x: -bounds.width * 0.39, z: bounds.depth * (0.17 + random() * 0.15) };
  const toward = { x: bounds.width * 0.35, z: -bounds.depth * (0.15 + random() * 0.15) };
  const { path, unit, top } = planThrow(solid, bounds, from, toward, random);
  const labels = landOn(solid.labels, top, die.label);
  const { geometry, cornerUvs } = dieMesh(solid, bounds.radius);
  const faces = await faceCanvases({ solid, cornerUvs, labels, tens: die.tens, palette });
  if (!surface.isConnected) {
    geometry.dispose();
    return null;
  }
  const view = createView(surface, geometry, faces, bounds);
  const { mesh } = view;
  const positions = geometry.getAttribute('position');
  const corners: Vector3[] = [];
  const unique = new Set<string>();
  for (let i = 0; i < positions.count; i++) {
    const corner = new Vector3().fromBufferAttribute(positions, i);
    const key = corner.toArray().join(',');
    if (!unique.has(key)) {
      unique.add(key);
      corners.push(corner);
    }
  }
  const end = path.frames.length - 1;
  const recorded = end / path.frameRate;
  // Astra keeps a throw under four and a quarter seconds.
  const seconds = Math.min(4.25, recorded);
  const pace = recorded > 0 ? seconds / recorded : 1;
  const localUp = new Vector3();
  const inverse = new Quaternion();
  const next = new Quaternion();
  const drawAt = (exact: number) => {
    const a = path.frames[Math.floor(exact)];
    const b = path.frames[Math.min(end, Math.floor(exact) + 1)];
    if (!a || !b) return;
    const mix = exact - Math.floor(exact);
    const at = (p: Float32Array, k: number) => p[k] ?? 0;
    mesh.position.set(
      at(a.positions, 0) + (at(b.positions, 0) - at(a.positions, 0)) * mix,
      at(a.positions, 1) + (at(b.positions, 1) - at(a.positions, 1)) * mix,
      at(a.positions, 2) + (at(b.positions, 2) - at(a.positions, 2)) * mix,
    );
    mesh.position.divideScalar(unit);
    mesh.quaternion
      .fromArray(Array.from(a.rotations))
      .slerp(next.fromArray(Array.from(b.rotations)), mix);
    // The collision hull is inset by 4%: keep the visible bevel on the tabletop.
    localUp.set(0, 1, 0).applyQuaternion(inverse.copy(mesh.quaternion).invert());
    for (const corner of corners) mesh.position.y = Math.max(mesh.position.y, -corner.dot(localUp));
    view.draw();
  };
  surface.dataset['state'] = 'ready';
  drawAt(0);
  let frame = 0;
  let closed = false;
  const half = (bounds.width * unit) / 2;
  return {
    hits: path.hits.map((hit) => ({
      time: hit.time * pace,
      speed: hit.speed,
      pan: Math.max(-1, Math.min(1, hit.x / half)),
      withDie: hit.withDie,
    })),
    play(reduced) {
      surface.dataset['state'] = 'rolling';
      // Whether this die was thrown or laid down still (reduced motion): read by the journeys.
      surface.dataset['motion'] = reduced || end <= 0 ? 'still' : 'thrown';
      return new Promise<void>((settle) => {
        const finish = () => {
          surface.dataset['state'] = 'settled';
          settle();
        };
        if (reduced || end <= 0) {
          drawAt(Math.max(0, end));
          finish();
          return;
        }
        const started = performance.now();
        const tick = (now: number) => {
          if (closed) return;
          const t = Math.max(0, Math.min(1, (now - started) / (seconds * 1000)));
          drawAt(t * end);
          if (t < 1) frame = requestAnimationFrame(tick);
          else finish();
        };
        frame = requestAnimationFrame(tick);
      });
    },
    dispose() {
      closed = true;
      cancelAnimationFrame(frame);
      view.dispose();
    },
  };
}
