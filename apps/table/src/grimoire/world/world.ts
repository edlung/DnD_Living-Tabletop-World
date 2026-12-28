import { MANNERS, type Burst, type BurstKind } from './bursts.ts';
import { look, onGlass, type View } from './camera.ts';
import { byProcessor } from './gl.ts';
import type { Eye, Piece, Setting } from './pieces.ts';
import { Pace } from './pace.ts';
import { Stage, type Frame } from './stage.ts';
import { sideOf, type Standing } from './standing.ts';
import { paintedBy } from './still.ts';
import { add, apart, mix, mix4, mul, size, sub, unit, type Vec3, type Vec4 } from './vec.ts';

/**
 * The table as a place (`docs/design/grimoire`, step 1 of `docs/GRIMOIRE_PLAN.md`): a camera over
 * real distances, lamps that light what stands near them, figures with their shadows, paintings
 * in a carved altarpiece, a board laid down for a fight. What stands there is said by a `Setting`;
 * the world carries every piece to its new place by itself, and `Stage` draws it.
 */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** The colour of candlelight, where a campaign has no light of its own. */
const WARM: Vec3 = [1, 0.76, 0.5];
const live = new Set<World>();

/** What a deed does to the table: who did it, whom it reached. */
export interface Stroke {
  readonly kind: BurstKind;
  /** The key of the piece it reaches. */
  readonly at: string;
  /** The key of the piece it comes from. */
  readonly by?: string | undefined;
  readonly paint: Vec3;
}

export class World {
  readonly #host: HTMLElement;
  readonly #canvas = document.createElement('canvas');
  readonly #gl: WebGL2RenderingContext | null;
  readonly #stage: Stage | null = null;
  readonly #pace = new Pace();
  readonly #on = new Map<string, Standing>();
  readonly #watchers: { disconnect: () => void }[] = [];
  #want: Setting | null = null;
  #cam: { eye: Vec3; at: Vec3; fov: number } = { eye: [0, 5, 5], at: [0, 0, 0], fov: 33 };
  #air: Vec3 = [0, 0, 0];
  #shine: Vec3 = [0, 0, 0];
  #lights: Vec4[] = [];
  #bursts: Burst[] = [];
  #shake = 0;
  #view: View | null = null;
  #black = 1;
  #seen = true;
  #dirty = true;
  #now = 0;
  #last: Frame | null = null;
  #shown: (() => void) | null = null;

  /** `lit`: the table is there already, no curtain rises over it. */
  constructor(host: HTMLElement, o: { readonly lit?: boolean } = {}) {
    this.#host = host;
    if (o.lit) this.#black = 0;
    this.#canvas.setAttribute('aria-hidden', 'true');
    host.prepend(this.#canvas);
    // The pieces' own edges are smoothed as they are drawn: the glass need not do it again.
    this.#gl = this.#canvas.getContext('webgl2', { antialias: false, alpha: false });
    if (!this.#gl) return;
    const dirty = () => {
      this.#dirty = true;
    };
    if (byProcessor(this.#gl)) this.#pace.least();
    this.#stage = new Stage(this.#gl, dirty);
    paintedBy(this.#canvas, () => {
      if (this.#last) this.#stage?.draw(this.#last, this.#canvas.width, this.#canvas.height);
    });
    const seen = new IntersectionObserver((entries) => {
      this.#seen = entries[entries.length - 1]?.isIntersecting ?? true;
    });
    const sized = new ResizeObserver(dirty);
    seen.observe(host);
    sized.observe(host);
    this.#watchers.push(seen, sized);
    live.add(this);
    run();
  }

  /** False where the browser has no WebGL 2: the TV then shows a flat picture of the table. */
  get works(): boolean {
    return this.#gl !== null;
  }

  /** Told once, when every picture of the first setting stands on the table. */
  whole(done: () => void): void {
    if (this.#stage) this.#shown = done;
    else done();
  }

  set(want: Setting): void {
    const first = this.#want === null;
    this.#want = want;
    if (first) {
      const from: Eye = want.start ?? want.cam;
      this.#cam = { eye: from.eye, at: from.at, fov: from.fov };
      this.#air = want.air;
      this.#lights = [...want.lights];
    }
    const keys = new Set(want.pieces.map((p) => p.k));
    for (const p of want.pieces) {
      const it = this.#on.get(p.k);
      if (!it) {
        this.#on.set(p.k, fresh(p, first));
        continue;
      }
      if (p.kind === 'panel' && it.to.kind === 'panel' && p.art !== it.to.art) {
        it.was = it.to;
        it.m = calm.matches ? 1 : 0;
      }
      if (p.kind === 'tall' && p.hop && apart(p.pos, it.to.pos) > 0.05) {
        it.hop = 1;
        it.hopFrom = it.pos;
        it.hopLen = apart(p.pos, it.pos);
      }
      it.to = p;
      it.gone = false;
    }
    for (const [k, it] of this.#on) if (!keys.has(k)) it.gone = true;
    this.#dirty = true;
  }

  /** Shows a deed of the fight where it happens; a calm table only shows how it ended. */
  strike(stroke: Stroke): void {
    const it = this.#on.get(stroke.at);
    if (!it || calm.matches || !this.#seen) return;
    const by = stroke.by === undefined ? undefined : this.#on.get(stroke.by);
    const way = by && by !== it ? sub(it.pos, by.pos) : ([0, 0, 0] as const);
    const push: Vec3 = size(way) > 0.01 ? unit([way[0], 0, way[2]]) : [0, 0, 0];
    this.#burst(stroke.kind, it, push, stroke.paint);
    if (stroke.kind === 'turn') return;
    it.jolt = 1;
    it.flare = stroke.kind === 'blow' ? stroke.paint : mul(stroke.paint, 0.4);
    it.push = stroke.kind === 'blow' ? push : [0, 0, 0];
    if (stroke.kind !== 'blow') return;
    this.#shake = 1;
    if (by && by !== it) {
      by.jolt = 1;
      by.push = mul(push, 1.7);
      by.flare = [0, 0, 0];
    }
  }

  #burst(kind: BurstKind, it: Standing, push: Vec3, paint: Vec3): void {
    const foot: Vec3 = [
      it.to.pos[0],
      (it.to.kind === 'tall' ? it.to.ground : 0) ?? 0,
      it.to.pos[2],
    ];
    const at = kind === 'blow' ? add(foot, [0, it.h * 0.55, 0.1]) : foot;
    this.#bursts.push({ kind, at, push, began: this.#now, paint });
  }

  /** Where a point of the table is on the glass, as shares of its width and height. */
  spot(p: Vec3): [number, number] {
    return this.#view ? onGlass(this.#view, p) : [0.5, 0.5];
  }

  destroy(): void {
    live.delete(this);
    for (const watcher of this.#watchers) watcher.disconnect();
    this.#stage?.close();
    this.#gl?.getExtension('WEBGL_lose_context')?.loseContext();
    this.#canvas.remove();
  }

  frame(t: number, dt: number, whole: number): void {
    const want = this.#want;
    if (!this.#stage || !want || !this.#seen) return;
    if (calm.matches && !this.#dirty) return;
    this.#dirty = false;
    const w = this.#host.clientWidth;
    const h = this.#host.clientHeight;
    if (!w || !h) return;
    if (!calm.matches) this.#pace.took(whole);
    this.#now = t;
    this.#fit(w, h);
    this.#walk(dt);
    this.#follow(want, dt);
    this.#bursts = this.#bursts.filter((b) => t - b.began < MANNERS[b.kind].long);
    const { eye, at } = this.#breath(t, dt);
    const view = look(eye, at, this.#cam.fov, w / h);
    this.#view = view;
    const down = want.black ?? 0;
    const step = calm.matches ? 1 : dt * 0.8;
    this.#black =
      down > this.#black ? Math.min(down, this.#black + step) : Math.max(down, this.#black - step);
    this.#last = {
      view,
      want,
      on: [...this.#on.values()],
      air: this.#air,
      lights: this.#lights.map((light, i) => burning(light, i, t)),
      warm: want.warm ?? WARM,
      shine: this.#shine,
      flicker: calm.matches ? 0 : flame(t, 2) - 1,
      bursts: this.#bursts,
      t,
      focus: size(sub(want.cam.focus ?? this.#cam.at, view.eye)),
      soft: want.cam.soft ?? 0.55,
      black: this.#black,
      rich: this.#pace.rich,
      calm: calm.matches,
    };
    if (this.#stage.draw(this.#last, this.#canvas.width, this.#canvas.height)) this.#dirty = true;
    else {
      this.#shown?.();
      this.#shown = null;
    }
  }

  #fit(w: number, h: number): void {
    const k = Math.min(devicePixelRatio || 1, 2, this.#pace.most / Math.max(w, h));
    const [cw, ch] = [Math.round(w * k), Math.round(h * k)];
    if (this.#canvas.width === cw && this.#canvas.height === ch) return;
    this.#canvas.width = cw;
    this.#canvas.height = ch;
  }

  /** The one who looks breathes and leans a little: near things pass before far ones. */
  #breath(t: number, dt: number): { eye: Vec3; at: Vec3 } {
    const { eye, at } = this.#cam;
    if (calm.matches) return { eye, at };
    const far = apart(eye, at);
    this.#shake = Math.max(0, this.#shake - dt * 2.6);
    const blow = this.#shake ** 2 * far * 0.0055;
    return {
      eye: add(eye, [
        Math.sin(t * 0.21) * far * 0.017 + Math.sin(t * 47) * blow,
        Math.sin(t * 0.157) * far * 0.008 + Math.sin(t * 61 + 1) * blow,
        0,
      ]),
      at: add(at, [Math.sin(t * 53 + 2) * blow, 0, 0]),
    };
  }

  #follow(want: Setting, dt: number): void {
    const e = ease(dt);
    const slow = want.cam.slow ?? 1.7;
    this.#cam.eye = mix(this.#cam.eye, want.cam.eye, e(slow));
    this.#cam.at = mix(this.#cam.at, want.cam.at, e(slow));
    this.#cam.fov += (want.cam.fov - this.#cam.fov) * e(slow);
    this.#air = mix(this.#air, want.air, e(1.2));
    // A lamp shines from its own flames, wherever its picture has them.
    const flames = new Map<number, Vec3>();
    for (const it of this.#on.values()) {
      if (it.to.kind !== 'tall' || it.to.lamp === undefined || it.to.lamp < 0) continue;
      const at = this.#flames(it, it.to.art);
      if (at) flames.set(it.to.lamp, at);
    }
    this.#lights = want.lights.map((light, i) => {
      const at = flames.get(i);
      const to: Vec4 = at ? [at[0], at[1], at[2], light[3]] : light;
      const was = this.#lights[i];
      return was ? mix4(was, to, e(1.6)) : to;
    });
    const [k, much] = want.shines ?? ['', 0];
    const painting = this.#on.get(k)?.to.art;
    const facts = painting ? this.#stage?.texture(painting)?.facts : undefined;
    const shine: Vec3 = facts ? mul(facts.light, much) : painting ? this.#shine : [0, 0, 0];
    this.#shine = mix(this.#shine, shine, e(1.4));
  }

  #flames(it: Standing, art: string): Vec3 | null {
    const texture = this.#stage?.texture(art);
    const lamps = texture?.facts.lamps;
    if (!texture || !lamps?.length) return null;
    const all = lamps.reduce((sum, lamp) => sum + lamp[2], 0);
    const x = lamps.reduce((sum, lamp) => sum + lamp[0] * lamp[2], 0) / all;
    const y = lamps.reduce((sum, lamp) => sum + lamp[1] * lamp[2], 0) / all;
    const w = (it.h * texture.size[0]) / texture.size[1];
    // A little before its picture: it lights the side the eye sees.
    return [it.pos[0] + (x - 0.5) * w * it.side, y * it.h, it.pos[2] + 1.2];
  }

  /** A hand lifts a figure, carries it and puts it down. */
  #walk(dt: number): void {
    const e = ease(dt);
    for (const [k, it] of this.#on) {
      const full = it.to.kind === 'tall' ? (it.to.faint ?? 1) : 1;
      it.a += ((it.gone ? 0 : full) - it.a) * e(it.to.kind === 'panel' ? 1.6 : 4);
      if (it.gone && it.a < 0.02) {
        this.#on.delete(k);
        continue;
      }
      it.m = Math.min(1, it.m + dt / 1.5);
      this.#tip(it, dt);
      const side = sideOf(it.to);
      it.side = Math.abs(side - it.side) < 0.01 ? side : it.side + (side - it.side) * e(7);
      it.h += (it.to.h - it.h) * e(4);
      if (it.hop > 0 && !calm.matches) {
        it.hop = Math.max(0, it.hop - dt / Math.min(1.1, 0.45 + it.hopLen * 0.1));
        const q = 1 - it.hop;
        const at = mix(it.hopFrom, it.to.pos, q * q * (3 - 2 * q));
        const high = Math.sin(Math.PI * q) * Math.min(1.5, 0.45 + it.hopLen * 0.16);
        it.pos = [at[0], at[1] + high, at[2]];
      } else it.pos = calm.matches ? it.to.pos : mix(it.pos, it.to.pos, e(it.to.quick ?? 5));
      it.jolt = Math.max(0, it.jolt - dt / 0.6);
      const start = Math.sin(Math.PI * Math.min(1, (1 - it.jolt) * 1.5)) * it.jolt;
      it.at = start > 0 ? add(it.pos, it.push, start * 0.36) : it.pos;
    }
  }

  /** A figure falls as a thing does: slowly at first, then with a knock, and dust goes up. */
  #tip(it: Standing, dt: number): void {
    const lies = it.to.kind === 'tall' && it.to.lie === true;
    if (calm.matches || !lies) {
      it.lie = calm.matches ? Number(lies) : it.lie - it.lie * ease(dt)(5);
      it.tip = 0;
      return;
    }
    if (it.lie >= 1 && it.tip === 0) return;
    it.tip += dt * (2 + 9 * it.lie);
    it.lie += it.tip * dt;
    if (it.lie < 1) return;
    if (it.tip > 1.2) this.#burst('fall', it, [0, 0, 0], [0.62, 0.55, 0.46]);
    it.lie = 1;
    it.tip = it.tip > 1.2 ? -it.tip * 0.22 : 0;
  }
}

const fresh = (p: Piece, first: boolean): Standing => {
  const pos = first ? p.pos : (p.from ?? p.pos);
  return {
    to: p,
    pos,
    at: pos,
    a: first || calm.matches ? 1 : 0,
    lie: p.kind === 'tall' && p.lie ? 1 : 0,
    tip: 0,
    side: sideOf(p),
    h: p.h,
    hop: 0,
    hopFrom: p.pos,
    hopLen: 0,
    was: null,
    m: 1,
    gone: false,
    jolt: 0,
    push: [0, 0, 0],
    flare: [0, 0, 0],
  };
};

/** How a flame burns at a moment: 1 at rest. */
const flame = (t: number, i: number): number =>
  1 +
  0.018 * Math.sin(t * 6.1 + i * 2.7) +
  0.01 * Math.sin(t * 10.7 + i * 8.1) +
  0.03 * Math.sin(t * 1.7 + i * 13.5);
/** A lamp at this moment: its light trembles and moves a little, and every shadow with it. */
const burning = (light: Vec4, i: number, t: number): Vec4 =>
  calm.matches
    ? light
    : [
        light[0] + 0.05 * Math.sin(t * 3.7 + i * 2),
        light[1] + 0.06 * Math.sin(t * 5.3 + i * 4),
        light[2] + 0.05 * Math.sin(t * 4.3 + i),
        light[3] * flame(t, i),
      ];

const ease =
  (dt: number) =>
  (rate: number): number =>
    calm.matches ? 1 : 1 - Math.exp(-dt * rate);

let running = false;
let was = 0;
function run(): void {
  if (running) return;
  running = true;
  const tick = (ms: number) => {
    const whole = (ms - was) / 1000;
    const dt = Math.min(0.1, whole);
    was = ms;
    for (const world of live) world.frame(ms / 1000, dt, whole);
    if (live.size) requestAnimationFrame(tick);
    else running = false;
  };
  requestAnimationFrame((ms) => {
    was = ms;
    tick(ms);
  });
}
