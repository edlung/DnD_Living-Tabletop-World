import { fitCloth, tableSurface } from './table-surface.ts';
import type { DieSides } from '@ltw/contracts';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { throwRandom } from '../visual-random.ts';

import { d10Label, landOn, percentile, topSlot, type Quat } from './landing.ts';
import { d4FaceTextures, faceTextures, type FaceArt } from './labels.ts';
import { dieMesh, type DieMesh } from './mesh.ts';
import { simulate, type Hit, type Wall } from './simulate.ts';
import { solidOf, type DieKind } from './solids.ts';

/**
 * The 3D dice (Stage 510): three.js over a transparent canvas laid across the screen. A throw is
 * simulated first (`simulate.ts`), each die's labels are then set so the face it lands on shows the
 * server's value (`landing.ts`), and the recorded path plays with smooth interpolation. Dice cast
 * soft shadows onto the interface beneath them.
 */
/** The players' obsidian dice, or the DM's ivory ones. */
export type DiceSet = 'obsidian' | 'ivory';

export interface DieRequest {
  readonly sides: DieSides;
  readonly value: number;
  /** Rolled but not counted (Advantage, Disadvantage): drawn dimmed once at rest. */
  readonly dropped?: boolean;
}

/** Where thrown dice came to rest on the screen: their centre and the box around them. */
export interface Landing {
  /** Individual die centres as fractions of the canvas, for marking a discarded die in a tray. */
  readonly centers: readonly { x: number; y: number }[];
  readonly x: number;
  readonly y: number;
  readonly top: number;
  readonly bottom: number;
}

export interface Throw {
  /** Every bounce, for the sound, in seconds from the start. */
  readonly hits: readonly (Hit & { readonly pan: number })[];
  readonly duration: number;
  readonly rolling: readonly { time: number; speed: number; pan: number }[];
  /** The playhead after each frame actually drawn, also on a slow TV. */
  readonly onFrame: (listen: (elapsed: number) => void) => void;
  /** Settles when the dice are at rest: where they lie on the screen (CSS pixels). */
  readonly landed: Promise<Landing>;
}

const KIND: Readonly<Record<Exclude<DieSides, 100>, DieKind>> = {
  4: 'd4',
  6: 'd6',
  8: 'd8',
  10: 'd10',
  12: 'd12',
  20: 'd20',
};

interface Physical {
  readonly kind: DieKind;
  /** What the die must show, as its labels read (a d10 0–9). */
  readonly label: number;
  /** A percentile tens die shows "00"–"90". */
  readonly tens: boolean;
  readonly dropped: boolean;
}

function physicalDice(requests: readonly DieRequest[]): Physical[] {
  return requests.flatMap((request): Physical[] => {
    const dropped = request.dropped ?? false;
    if (request.sides === 100) {
      const { tens, units } = percentile(request.value);
      return [
        { kind: 'd10', label: tens, tens: true, dropped },
        { kind: 'd10', label: units, tens: false, dropped },
      ];
    }
    const kind = KIND[request.sides];
    return [
      {
        kind,
        label: kind === 'd10' ? d10Label(request.value) : request.value,
        tens: false,
        dropped,
      },
    ];
  });
}

export class DiceEngine {
  readonly #canvas: HTMLCanvasElement;
  readonly #renderer: THREE.WebGLRenderer;
  readonly #tray: boolean;
  readonly #scene = new THREE.Scene();
  readonly #camera = new THREE.PerspectiveCamera(32, 1, 1, 200);
  readonly #gold = new THREE.MeshStandardMaterial({
    color: '#c9a45c',
    metalness: 1,
    roughness: 0.28,
  });
  readonly #meshes = new Map<string, DieMesh>();
  readonly #materials = new Map<string, THREE.MeshStandardMaterial>();
  readonly #arts: Readonly<Record<DiceSet, FaceArt>>;
  readonly #light: THREE.DirectionalLight;
  readonly #reflections: THREE.WebGLRenderTarget;
  readonly #clothTable: boolean;
  readonly #catcher: ReturnType<typeof tableSurface>;
  #dice: THREE.Mesh[] = [];
  #frame = 0;

  constructor(
    canvas: HTMLCanvasElement,
    arts: Readonly<Record<DiceSet, FaceArt>>,
    layout: 'screen' | 'tray' = 'screen',
    cloth?: HTMLImageElement | null,
  ) {
    this.#tray = layout === 'tray';
    this.#clothTable = cloth !== undefined;
    this.#canvas = canvas;
    this.#arts = arts;
    this.#renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.#renderer.setClearColor(0x000000, 0);
    this.#renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.#renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.#renderer.toneMappingExposure = 1.05;
    this.#renderer.shadowMap.enabled = true;
    this.#renderer.shadowMap.type = THREE.PCFShadowMap;
    const environment = new THREE.PMREMGenerator(this.#renderer);
    const room = new RoomEnvironment();
    this.#reflections = environment.fromScene(room, 0.04);
    this.#scene.environment = this.#reflections.texture;
    room.dispose();
    // Reflections for the gold; the stone faces take little of them.
    this.#scene.environmentIntensity = 0.75;
    environment.dispose();
    this.#scene.add(
      new THREE.HemisphereLight(cloth === undefined ? '#9fd6e6' : '#fff6e6', '#2a1c0c', 0.5),
    );
    this.#light = new THREE.DirectionalLight('#ffd8a0', 2.6);
    this.#light.position.set(-8, 24, 10);
    this.#light.castShadow = true;
    const shadowSize = this.#tray ? 768 : 2048;
    this.#light.shadow.mapSize.set(shadowSize, shadowSize);
    this.#light.shadow.radius = 6;
    this.#light.shadow.bias = -0.0004;
    this.#scene.add(this.#light, this.#light.target);
    const rim = new THREE.DirectionalLight(cloth === undefined ? '#46c0dc' : '#eee0c7', 0.9);
    rim.position.set(10, 6, -12);
    this.#scene.add(rim);
    this.#catcher = tableSurface(cloth);
    this.#scene.add(this.#catcher);
    this.#camera.position.set(0, 30, 13);
    this.#camera.lookAt(0, 0, 0);
    // The first throw projects the table's walls before the renderer has drawn a frame.
    this.#camera.updateMatrixWorld();
    this.resize();
    if (this.#tray) {
      // Upload the six enamel faces and compile the shadows before the first visible bounce.
      const die: Physical = { kind: 'd6', label: 1, tens: false, dropped: false };
      const mesh = this.#mesh('d6', 1);
      const sample = new THREE.Mesh(
        mesh.geometry,
        this.#materialsFor(die, solidOf('d6').labels, mesh, 'obsidian', true),
      );
      sample.castShadow = true;
      this.#scene.add(sample);
      this.#renderer.render(this.#scene, this.#camera);
      this.#scene.remove(sample);
    }
  }

  /** Fits the canvas and the camera to the screen. */
  resize(): void {
    const width = this.#canvas.clientWidth || window.innerWidth;
    const height = this.#canvas.clientHeight || window.innerHeight;
    this.#renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, this.#tray ? Math.min(2, 1440 / width) : 2),
    );
    this.#renderer.setSize(width, height, false);
    this.#camera.aspect = width / height;
    this.#camera.fov = 32;
    this.#camera.updateProjectionMatrix();
    fitCloth(this.#catcher, (x, y) => this.#onTable(x, y));
  }

  /** Where screen points (NDC) meet the table. */
  #onTable(x: number, y: number): THREE.Vector3 {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(x, y), this.#camera);
    const point = new THREE.Vector3();
    ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), point);
    return point;
  }

  /** The table inside the screen's edges: corners and inward walls. */
  #table() {
    // The middle of the screen: clear of the top bar above and the dock below.
    const across = 0.82;
    const corners = [
      this.#onTable(-across, -0.62),
      this.#onTable(across, -0.62),
      this.#onTable(across, 0.66),
      this.#onTable(-across, 0.66),
    ];
    const center = corners
      .reduce((sum, corner) => sum.add(corner), new THREE.Vector3())
      .divideScalar(4);
    const walls: Wall[] = corners.map((corner, index) => {
      const next = corners[(index + 1) % corners.length] ?? corner;
      let nx = -(next.z - corner.z);
      let nz = next.x - corner.x;
      const norm = Math.hypot(nx, nz) || 1;
      nx /= norm;
      nz /= norm;
      if ((center.x - corner.x) * nx + (center.z - corner.z) * nz < 0) {
        nx = -nx;
        nz = -nz;
      }
      return { x: corner.x, z: corner.z, nx, nz };
    });
    const [nearLeft, nearRight, , farLeft] = corners;
    const span = Math.min(
      (nearRight?.x ?? 1) - (nearLeft?.x ?? 0),
      (nearLeft?.z ?? 1) - (farLeft?.z ?? 0),
    );
    return { corners, walls, center, span };
  }

  #mesh(kind: DieKind, size: number): DieMesh {
    const key = `${kind}:${size.toFixed(2)}`;
    const known = this.#meshes.get(key);
    if (known) return known;
    const built = dieMesh(solidOf(kind), size);
    this.#meshes.set(key, built);
    return built;
  }

  #faceMaterial(key: string, make: () => { map: THREE.Texture; emissiveMap: THREE.Texture }) {
    const known = this.#materials.get(key);
    if (known) return known;
    const { map, emissiveMap } = make();
    const material = new THREE.MeshStandardMaterial({
      map,
      emissiveMap,
      emissive: new THREE.Color('#8a6a33'),
      emissiveIntensity: 0.6,
      roughness: 0.48,
      metalness: 0.04,
      envMapIntensity: 0.35,
    });
    this.#materials.set(key, material);
    return material;
  }

  /** The materials of a die whose label slots read `labels`, gold last. */
  #materialsFor(
    physical: Physical,
    labels: readonly number[],
    mesh: DieMesh,
    set: DiceSet,
    pipped: boolean,
  ): THREE.Material[] {
    const solid = solidOf(physical.kind);
    const art = this.#arts[set];
    const faces = solid.faces.map((face, index) => {
      if (solid.vertexLabels) {
        const corners = face.map(
          (vertex, corner) =>
            [
              mesh.cornerUvs[index]?.[corner]?.[0] ?? 0.5,
              mesh.cornerUvs[index]?.[corner]?.[1] ?? 0.5,
              labels[vertex] ?? 0,
            ] as const,
        );
        const key = `${set}:d4:${String(index)}:${corners.map((corner) => corner[2]).join('-')}`;
        return this.#faceMaterial(key, () => d4FaceTextures(corners, art));
      }
      const label = labels[index] ?? 0;
      const text = physical.tens ? `${String(label)}0`.padStart(2, '0') : String(label);
      return this.#faceMaterial(
        `${set}:${physical.kind}:${text}:${pipped ? 'pips' : 'numeral'}`,
        () => faceTextures(physical.kind, text, art, pipped),
      );
    });
    return [...faces, this.#gold];
  }

  #dimAtRest(die: THREE.Mesh): void {
    die.material = (die.material as THREE.Material[]).map((material) => {
      const dim = (material as THREE.MeshStandardMaterial).clone();
      dim.color.multiplyScalar(0.35);
      dim.emissiveIntensity = 0.1;
      return dim;
    });
  }

  /** The same tray and walls on a phone and a TV. Only the spectator's framing changes. */
  #sharedTable(trayAspect = 1.2) {
    const viewportAspect = this.#camera.aspect;
    this.#camera.aspect = trayAspect;
    this.#camera.updateProjectionMatrix();
    const table = this.#table();
    this.#camera.aspect = viewportAspect;
    const halfFov = THREE.MathUtils.degToRad(this.#camera.fov / 2);
    this.#camera.fov = THREE.MathUtils.radToDeg(
      2 * Math.atan(Math.tan(halfFov) * Math.max(1, trayAspect / viewportAspect)),
    );
    this.#camera.updateProjectionMatrix();
    fitCloth(this.#catcher, (x, y) => this.#onTable(x, y));
    return table;
  }

  /** A shared roll key reproduces the physical throw. The given faces determine its outcome. */
  throw(
    requests: readonly DieRequest[],
    set: DiceSet,
    rollKey?: string,
    layout: 'screen' | 'tray' = 'screen',
  ): Throw {
    this.clear(false);
    this.resize();
    const dice = physicalDice(requests);
    const { corners, walls, center, span } = rollKey
      ? this.#sharedTable(layout === 'tray' ? 1.6 : 1.2)
      : this.#table();
    const size =
      layout === 'tray'
        ? Math.max(1, Math.min(4.2, span * 0.18))
        : this.#clothTable && dice.length < 3
          ? THREE.MathUtils.clamp(span * 0.16, 1.2, 3.2)
          : Math.max(0.8, Math.min(1.8, span * (rollKey && dice.length < 3 ? 0.095 : 0.07)));
    const from = corners[1] ?? center;
    const launch = layout === 'tray' ? 0.4 : 0.75;
    const simulation = simulate(
      dice.map((die) => ({ kind: die.kind, size })),
      walls,
      {
        x: center.x + (from.x - center.x) * launch,
        z: center.z + (from.z - center.z) * launch,
        towardX: center.x - span * (layout === 'tray' ? 0.4 : 0.12),
        towardZ: center.z + span * 0.05,
        columns: layout === 'tray' ? 2 : dice.length,
      },
      rollKey ? throwRandom(rollKey) : Math.random,
    );
    this.#dice = dice.map((physical, index) => {
      const solid = solidOf(physical.kind);
      const rest = simulation.finalRotations[index] ?? ([0, 0, 0, 1] as Quat);
      const labels = landOn(solid.labels, topSlot(solid, rest), physical.label);
      const mesh = this.#mesh(physical.kind, size);
      const die = new THREE.Mesh(
        mesh.geometry,
        this.#materialsFor(
          physical,
          labels,
          mesh,
          set,
          layout === 'tray' && physical.kind === 'd6',
        ),
      );
      die.castShadow = true;
      this.#scene.add(die);
      return die;
    });
    const duration = (simulation.frames.length - 1) / simulation.frameRate;
    const width = Math.max(1, (corners[1]?.x ?? 1) - (corners[0]?.x ?? 0));
    const pan = (x: number) => Math.max(-1, Math.min(1, ((x - center.x) / width) * 2));
    const hits = simulation.hits.map((hit) => ({ ...hit, pan: pan(hit.x) }));
    const rolling = simulation.rolling.map((m) => ({ ...m, pan: pan(m.x) }));
    let notify: ((elapsed: number) => void) | undefined;
    const landed = new Promise<Landing>((resolve) => {
      let previousPaint: number | null = null;
      let elapsed = 0;
      const pose = (frame: number, die: THREE.Mesh, index: number, mix: number) => {
        const a = simulation.frames[frame];
        const b = simulation.frames[Math.min(frame + 1, simulation.frames.length - 1)];
        if (!a || !b) return;
        const p = index * 3;
        const r = index * 4;
        die.position.set(
          (a.positions[p] ?? 0) + ((b.positions[p] ?? 0) - (a.positions[p] ?? 0)) * mix,
          (a.positions[p + 1] ?? 0) + ((b.positions[p + 1] ?? 0) - (a.positions[p + 1] ?? 0)) * mix,
          (a.positions[p + 2] ?? 0) + ((b.positions[p + 2] ?? 0) - (a.positions[p + 2] ?? 0)) * mix,
        );
        const qa = new THREE.Quaternion(
          a.rotations[r],
          a.rotations[r + 1],
          a.rotations[r + 2],
          a.rotations[r + 3],
        );
        const qb = new THREE.Quaternion(
          b.rotations[r],
          b.rotations[r + 1],
          b.rotations[r + 2],
          b.rotations[r + 3],
        );
        die.quaternion.copy(qa.slerp(qb, mix));
      };
      const tick = () => {
        const now = performance.now();
        if (previousPaint !== null) {
          // A late GPU frame must still show the intervening bounces, especially on a TV.
          const delta = (now - previousPaint) / 1000;
          elapsed += this.#tray ? Math.min(delta, 1 / 12) : delta;
        }
        previousPaint = now;
        const exact = Math.min(elapsed * simulation.frameRate, simulation.frames.length - 1);
        const frame = Math.floor(exact);
        for (const [index, die] of this.#dice.entries()) pose(frame, die, index, exact - frame);
        if (elapsed >= duration)
          this.#dice.forEach((die, i) => {
            if (dice[i]?.dropped) this.#dimAtRest(die);
          });
        this.#renderer.render(this.#scene, this.#camera);
        notify?.(Math.min(elapsed, duration));
        // Compiling the first die's face shaders can take a frame. Give both screens the full throw.
        if (elapsed === 0) previousPaint = performance.now();
        if (elapsed < duration) {
          this.#frame = requestAnimationFrame(tick);
          return;
        }
        const rect = this.#canvas.getBoundingClientRect();
        const toScreen = (point: THREE.Vector3) => {
          const projected = point.clone().project(this.#camera);
          return {
            x: rect.left + ((projected.x + 1) / 2) * rect.width,
            y: rect.top + ((1 - projected.y) / 2) * rect.height,
          };
        };
        const reach = new THREE.Vector3(0, 0, size);
        const points = this.#dice.flatMap((die) => [
          toScreen(die.position.clone().sub(reach)),
          toScreen(die.position.clone().add(reach)),
        ]);
        const xs = points.map((point) => point.x);
        const ys = points.map((point) => point.y);
        resolve({
          centers: this.#dice.map((die) => {
            const point = die.position.clone().project(this.#camera);
            return { x: (point.x + 1) / 2, y: (1 - point.y) / 2 };
          }),
          x: (Math.min(...xs) + Math.max(...xs)) / 2,
          y: (Math.min(...ys) + Math.max(...ys)) / 2,
          top: Math.min(...ys),
          bottom: Math.max(...ys),
        });
      };
      this.#frame = requestAnimationFrame(tick);
    });
    return {
      hits,
      rolling,
      duration,
      landed,
      onFrame: (listen) => {
        notify = listen;
      },
    };
  }

  /** Takes the dice away (the overlay fades them first). */
  clear(drawEmpty = true): void {
    cancelAnimationFrame(this.#frame);
    for (const die of this.#dice) {
      this.#scene.remove(die);
      // Dimmed clones belong to their die; shared label materials and the gold stay.
      for (const material of die.material as THREE.Material[]) {
        if (material !== this.#gold && !this.#shared(material)) material.dispose();
      }
    }
    this.#dice = [];
    if (drawEmpty) this.#renderer.render(this.#scene, this.#camera);
  }

  #shared(material: THREE.Material): boolean {
    for (const known of this.#materials.values()) if (known === material) return true;
    return false;
  }

  dispose(): void {
    this.clear(false);
    for (const material of this.#materials.values()) {
      material.map?.dispose();
      material.emissiveMap?.dispose();
      material.dispose();
    }
    for (const mesh of this.#meshes.values()) mesh.geometry.dispose();
    this.#gold.dispose();
    this.#catcher.geometry.dispose();
    if (this.#catcher.material instanceof THREE.MeshStandardMaterial)
      this.#catcher.material.map?.dispose();
    this.#catcher.material.dispose();
    this.#reflections.dispose();
    this.#light.shadow.dispose();
    this.#renderer.dispose();
    if (!this.#canvas.isConnected) this.#renderer.forceContextLoss();
  }
}
