import type { RollResult } from '../../roll.ts';
import { DIE_FRAG, DIE_VERT } from './die-shaders.ts';
import { FIGURE, rest, solid, spin, times, type DieSides, type Mat3 } from './solid.ts';
import type { Vec3 } from './vec.ts';

/**
 * The throw on the table's glass: every die of a roll flies from the hand of the one who threw it
 * and stops on the wood with its rolled number up. The numbers are rolled before (`roll.ts`); the
 * throw only shows them.
 */
export type Tone = 'bone' | 'blood' | 'night' | 'gold';
export interface GlassDie {
  readonly sides: DieSides;
  /** The number on the side that lies up. */
  readonly value: number;
  /** The numbers of the sides, for a ten-sided die that counts from 0 or in tens. */
  readonly tens?: 'units' | 'tens';
  readonly tone: Tone;
  /** Not counted (advantage or disadvantage): it lies in the shade. */
  readonly dropped?: boolean;
  /** A twenty shines, a one smoulders: seen from the sofa before the number is read. */
  readonly omen?: 'good' | 'bad';
}
export interface Landing {
  /** Shares of the glass. */
  readonly x: number;
  readonly y: number;
  /** The die's half as a share of the glass's short side. */
  readonly size: number;
}

type Paint = Readonly<Record<Tone, readonly [Vec3, Vec3]>>;
/** The dice of a book: the letters of their numbers, and the glass and the numbers of each kind. */
export interface DiceDress {
  readonly font: string;
  readonly paint: Partial<Paint>;
  /** The colour of the lamps over the table. */
  readonly lamp?: Vec3;
}
const GOTHIC: DiceDress = { font: "'LTW Gotik', Georgia, serif", paint: {} };
/** Candlelight on the dice, where a book's lamps have no colour of their own. */
const CANDLE: Vec3 = [1, 0.82, 0.6];
const OMENS: Readonly<Record<'good' | 'bad', Vec3>> = {
  good: [0.95, 0.62, 0.2],
  bad: [0.62, 0.04, 0.03],
};
const PAINT: Paint = {
  bone: [
    [0.62, 0.55, 0.44],
    [0.22, 0.02, 0.02],
  ],
  blood: [
    [0.26, 0.015, 0.015],
    [0.95, 0.8, 0.55],
  ],
  night: [
    [0.05, 0.05, 0.06],
    [0.85, 0.66, 0.34],
  ],
  gold: [
    [0.72, 0.5, 0.18],
    [0.12, 0.02, 0.02],
  ],
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const MOST = 12;

/** The dice of a roll as they lie: a hundred-sided one is tens and units; the first `MOST` fall. */
export function glassDice(result: RollResult, foe = false): GlassDie[] {
  const dice = result.dice.flatMap((die): GlassDie[] => {
    const dropped = die.dropped ? { dropped: true } : {};
    if (die.sides === 100) {
      const units = die.value % 10;
      const tens = Math.floor((die.value % 100) / 10);
      return [
        { sides: 10, value: tens || 10, tens: 'tens', tone: 'night', ...dropped },
        { sides: 10, value: units || 10, tens: 'units', tone: 'night', ...dropped },
      ];
    }
    const best = die.sides === 20 && die.value === 20;
    const tone: Tone = foe ? 'blood' : best ? 'gold' : die.sides === 20 ? 'bone' : 'night';
    const omen =
      die.sides !== 20 || die.dropped || (die.value !== 1 && !best)
        ? {}
        : { omen: best ? ('good' as const) : ('bad' as const) };
    return [{ sides: die.sides, value: die.value, tone, ...omen, ...dropped }];
  });
  return dice.slice(0, MOST);
}

/** The digits of every side, drawn once: 1 to 20, then the tens. */
let digits: HTMLCanvasElement | null = null;
function atlas(font: string): HTMLCanvasElement {
  digits ??= document.createElement('canvas');
  digits.width = digits.height = 1536;
  const x = digits.getContext('2d');
  if (!x) return digits;
  x.fillStyle = '#000';
  x.fillRect(0, 0, 1536, 1536);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const words = [
    '0',
    ...Array.from({ length: 20 }, (_, i) => String(i + 1)),
    ...Array.from({ length: 10 }, (_, i) => `${String((i + 1) % 10)}0`),
  ];
  words.forEach((word, i) => {
    const [cx, cy] = [(i % 6) * 256 + 128, Math.floor(i / 6) * 256 + 128];
    x.font = `400 ${word.length > 1 ? 170 : 206}px ${font}`;
    x.fillText(word, cx, cy + 16);
    if (i === 6 || i === 9) x.fillRect(cx - 42, cy + 88, 84, 13);
  });
  return digits;
}
/** The cell of the sheet a side's number is drawn in. */
const cellOf = (die: GlassDie, num: number): number =>
  die.tens === 'tens' ? 20 + num : die.tens === 'units' && num === 10 ? 0 : num;

interface Flight {
  readonly die: GlassDie;
  readonly to: Landing;
  readonly from: readonly [number, number];
  readonly end: Mat3;
  readonly axis: Vec3;
  readonly turns: number;
  readonly late: number;
}

export class DiceGlass {
  readonly #host: HTMLElement;
  readonly #canvas = document.createElement('canvas');
  readonly #gl: WebGL2RenderingContext | null;
  #program: WebGLProgram | null = null;
  #flights: readonly Flight[] = [];
  #run = 0;
  #dress = GOTHIC;
  #letters: (() => void) | null = null;

  constructor(host: HTMLElement) {
    this.#host = host;
    this.#canvas.setAttribute('aria-hidden', 'true');
    host.append(this.#canvas);
    this.#gl = this.#canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true });
    this.#setup();
  }

  #setup(): void {
    const g = this.#gl;
    if (!g) return;
    const program = g.createProgram();
    for (const [kind, source] of [
      [g.VERTEX_SHADER, DIE_VERT],
      [g.FRAGMENT_SHADER, DIE_FRAG],
    ] as const) {
      const shader = g.createShader(kind);
      if (!shader) continue;
      g.shaderSource(shader, source);
      g.compileShader(shader);
      g.attachShader(program, shader);
    }
    g.linkProgram(program);
    g.useProgram(program);
    this.#program = program;
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const at = g.getAttribLocation(program, 'a');
    g.enableVertexAttribArray(at);
    g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
    const sheet = g.createTexture();
    const load = () => {
      g.bindTexture(g.TEXTURE_2D, sheet);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, atlas(this.#dress.font));
      g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    };
    this.#letters = load;
    this.wear(GOTHIC);
  }

  /** Puts a book's dress on the dice. */
  wear(dress: DiceDress | null): void {
    this.#dress = dress ?? GOTHIC;
    const load = this.#letters;
    if (!load) return;
    load();
    void document.fonts.load(`400 100px ${this.#dress.font}`, '20').then(load, () => undefined);
  }

  clear(): void {
    this.#run += 1;
    this.#flights = [];
    this.#fit();
  }

  destroy(): void {
    this.#run += 1;
    this.#gl?.getExtension('WEBGL_lose_context')?.loseContext();
    this.#canvas.remove();
  }

  /** Throws the dice; done when the last one lies still. False when another throw took its place. */
  throw(
    dice: readonly GlassDie[],
    to: readonly Landing[],
    o: { from?: readonly [number, number]; ms?: number } = {},
  ): Promise<boolean> {
    this.#run += 1;
    const run = this.#run;
    const ms = o.ms ?? 1700;
    const from = o.from ?? [1.12, 1.25];
    this.#flights = dice.flatMap((die, i): Flight[] => {
      const spot = to[i];
      if (!spot) return [];
      return [
        {
          die,
          to: spot,
          from: [from[0], from[1] + i * 0.05],
          end: rest(die.sides, die.value),
          axis: [0.7 + Math.random(), 0.9 * (Math.random() - 0.5), 0.4 * (Math.random() - 0.5)],
          turns: 12 + Math.random() * 5,
          late: i * 60,
        },
      ];
    });
    if (calm.matches || !this.#gl) {
      this.#draw(Infinity, ms);
      return Promise.resolve(true);
    }
    const began = performance.now();
    const whole = ms + Math.max(0, dice.length - 1) * 60;
    return new Promise((done) => {
      const tick = (now: number) => {
        if (run !== this.#run) {
          done(false);
          return;
        }
        this.#draw(now - began, ms);
        if (now - began < whole) requestAnimationFrame(tick);
        else done(true);
      };
      requestAnimationFrame(tick);
    });
  }

  #fit(): [number, number, number] {
    const r = Math.min(2, devicePixelRatio || 1);
    const w = this.#host.clientWidth;
    const h = this.#host.clientHeight;
    const [cw, ch] = [Math.round(w * r), Math.round(h * r)];
    if (this.#canvas.width !== cw || this.#canvas.height !== ch) {
      this.#canvas.width = cw;
      this.#canvas.height = ch;
    }
    const g = this.#gl;
    g?.viewport(0, 0, cw, ch);
    g?.disable(g.SCISSOR_TEST);
    g?.clearColor(0, 0, 0, 0);
    g?.clear(g.COLOR_BUFFER_BIT);
    return [w, h, r];
  }

  #draw(at: number, ms: number): void {
    const [w, h, r] = this.#fit();
    const g = this.#gl;
    if (!g || !w || !h) return;
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.enable(g.SCISSOR_TEST);
    for (const f of this.#flights) {
      const t = Math.min(1, Math.max(0, (at - f.late) / ms));
      const ease = 1 - (1 - t) ** 3;
      const q = Math.min(t, 0.86) / 0.86;
      const jump = Math.abs(Math.cos(q * Math.PI * 2.5)) * (1 - t) ** 1.6;
      const x = w * (f.from[0] + (f.to.x - f.from[0]) * ease);
      const y = h * (f.from[1] + (f.to.y - f.from[1]) * ease) - jump * Math.min(w, h) * 0.32;
      const k = Math.min(w, h) * f.to.size * (1 + jump * 0.4);
      const turned = t < 1 ? times(spin(f.axis, (1 - ease) * f.turns), f.end) : f.end;
      const glow = f.die.omen && !f.die.dropped ? Math.max(0, (t - 0.82) / 0.18) : 0;
      this.#one(f.die, turned, [x * r, (h - y) * r], k * r, Math.min(1, jump * 1.4), glow);
    }
  }

  #one(
    die: GlassDie,
    m: Mat3,
    o: readonly [number, number],
    k: number,
    j: number,
    glow: number,
  ): void {
    const g = this.#gl;
    const program = this.#program;
    if (!g || !program) return;
    const u = (name: string) => g.getUniformLocation(program, name);
    // Only the die's own square of the glass is drawn, with room for its shadow.
    g.scissor(
      Math.max(0, Math.floor(o[0] - k * 1.9)),
      Math.max(0, Math.floor(o[1] - k * 1.9)),
      Math.ceil(k * 4.4),
      Math.ceil(k * 3.8),
    );
    const faces = solid(die.sides);
    const planes = new Float32Array(80);
    const ups = new Float32Array(60);
    const nums = new Float32Array(20);
    faces.forEach((side, i) => {
      planes.set([...side.n, side.off], i * 4);
      ups.set(side.up, i * 3);
      nums[i] = cellOf(die, side.num);
    });
    g.uniform2f(u('O'), o[0], o[1]);
    g.uniform1f(u('K'), k);
    g.uniform1f(u('J'), j);
    g.uniform1f(u('Y'), FIGURE[die.sides]);
    g.uniform1f(u('W'), die.dropped ? 0.45 : 1);
    g.uniformMatrix3fv(u('Q'), false, [
      ...[m[0][0], m[1][0], m[2][0]],
      ...[m[0][1], m[1][1], m[2][1]],
      ...[m[0][2], m[1][2], m[2][2]],
    ]);
    g.uniform4fv(u('N'), planes);
    g.uniform3fv(u('X'), ups);
    g.uniform1fv(u('num'), nums);
    g.uniform1i(u('n'), faces.length);
    const [paint, ink] = this.#dress.paint[die.tone] ?? PAINT[die.tone];
    g.uniform3f(u('A'), ...paint);
    g.uniform3f(u('B'), ...ink);
    g.uniform3f(u('L'), ...(this.#dress.lamp ?? CANDLE));
    g.uniform1f(u('G'), glow * 0.8);
    g.uniform3f(u('H'), ...OMENS[die.omen ?? 'good']);
    g.uniform1f(u('t'), 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
