import { After, Veil } from './after.ts';
import { Air } from './air.ts';
import { Bursts, flashOf, type Burst } from './bursts.ts';
import type { View } from './camera.ts';
import { breathed, framed } from './framed.ts';
import { program, type Program } from './gl.ts';
import { Mist } from './mist.ts';
import type { Flat, Panel, Setting } from './pieces.ts';
import { Shade, type Caster } from './shade.ts';
import { KIND, PIECE_FRAG, PIECE_VERT, type Kind } from './shaders.ts';
import { stands, UP, type Standing } from './standing.ts';
import { Textures, type Texture } from './textures.ts';
import { add, mul, size, type Vec3, type Vec4 } from './vec.ts';

/** One moment of the table as the world has worked it out; the stage only draws it. */
export interface Frame {
  readonly view: View;
  readonly want: Setting;
  readonly on: readonly Standing[];
  readonly air: Vec3;
  /** The lamps as they burn at this moment. */
  readonly lights: readonly Vec4[];
  readonly warm: Vec3;
  /** The colour the painting in the middle throws on the table. */
  readonly shine: Vec3;
  /** How much a flame is brighter now than at rest. */
  readonly flicker: number;
  readonly bursts: readonly Burst[];
  readonly t: number;
  readonly focus: number;
  readonly soft: number;
  readonly black: number;
  readonly rich: boolean;
  readonly calm: boolean;
}
interface Quad {
  readonly uv?: Vec4 | undefined;
  readonly n?: Vec3;
  readonly a?: number;
  readonly glow?: number | undefined;
  /** How deep the light finds the relief of the paint. */
  readonly relief?: number;
  /** The colour of a ring, a halo, or of a figure that was struck. */
  readonly tint?: Vec3 | undefined;
  readonly burns?: boolean;
  readonly grid?: number | undefined;
  readonly cells?: readonly [number, number] | undefined;
  readonly mark?: readonly [number, number] | undefined;
  /** A part of a picture whose other part stands beside it: its sides are no edges. */
  readonly cut?: boolean | undefined;
  /** What a whole picture is beyond its own edge, and how soft and dim a ground is (`GO` of the shader). */
  readonly past?: Vec3 | undefined;
}
const DARK: Vec3 = [0, 0, 0];
/** Beyond the edge of a whole picture: its ground goes on, or there is nothing. */
const GOES_ON: Vec3 = [1, 0, 0];
const ENDS: Vec3 = [2, 0, 0];
/** The place a cut-out thing is held up before: out of focus, and darker than the thing. */
const GROUND: Vec3 = [0, 5, 0.5];
/** Any less bare than this is a painting with a worn edge, not a thing cut out. */
const CUT_OUT = 0.005;
/**
 * How bright a kind of piece should lie in the light, and how far it may be helped to it: the eye
 * gets used to a white table as it does to a black one, and no campaign's wood burns out.
 */
const USED: Readonly<Partial<Record<Kind, readonly [number, number, number]>>> = {
  wood: [0.23, 0.34, 1.5],
  laid: [0.4, 0.46, 1.1],
  altar: [0.34, 0.46, 1.08],
  stands: [0.38, 0.54, 1.1],
  mirror: [0.4, 0.62, 1],
};
function used(kind: Kind, light: Vec3): number {
  const [aim, least, most] = USED[kind] ?? [1, 1, 1];
  const lum = light[0] * 0.3 + light[1] * 0.55 + light[2] * 0.15;
  return Math.min(most, Math.max(least, aim / Math.max(0.05, lum)));
}
/** Where the painting's light comes from. */
const PAINTING: Vec3 = [0, 4.9, -5];

export class Stage {
  readonly #gl: WebGL2RenderingContext;
  readonly #textures: Textures;
  readonly #piece: Program;
  readonly #shade: Shade;
  readonly #veil: Veil;
  /** What makes the table rich, made one by one after the table is seen (`#more`). */
  #after: After | null = null;
  #mist: Mist | null = null;
  #air: Air | null = null;
  #bursts: Bursts | null = null;
  /** A picture was asked for that has not come yet. */
  #wanting = false;

  constructor(gl: WebGL2RenderingContext, changed: () => void) {
    this.#gl = gl;
    this.#textures = new Textures(gl, changed);
    this.#piece = program(gl, PIECE_VERT, PIECE_FRAG);
    this.#shade = new Shade(gl);
    this.#veil = new Veil(gl);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  texture(url: string, tiled = false): Texture | null {
    const found = this.#textures.get(url, tiled);
    if (found.ready) return found;
    this.#wanting = true;
    return null;
  }

  /**
   * Shaders take a slow device long to make. The table is shown with the light and the shadows first;
   * each frame after that one thing more is begun, and used once it is ready.
   */
  #more(rich: boolean): boolean {
    const gl = this.#gl;
    if (!this.#bursts) this.#bursts = new Bursts(gl);
    else if (!rich) return false;
    else if (!this.#after) this.#after = new After(gl);
    else if (!this.#mist) this.#mist = new Mist(gl);
    else if (!this.#air) this.#air = new Air(gl);
    else return this.#after.ready && this.#mist.ready && this.#air.ready;
    return false;
  }

  /** Draws the moment on a glass of `w` by `h` points; true while a picture is still on its way. */
  draw(f: Frame, w: number, h: number): boolean {
    const gl = this.#gl;
    this.#wanting = false;
    gl.disable(gl.DEPTH_TEST);
    const casters = f.on.flatMap((it): Caster[] => {
      if (it.to.kind !== 'tall' || it.to.shade === undefined || it.a < 0.03) return [];
      const texture = this.texture(it.to.art);
      return texture ? [{ it, p: it.to, texture }] : [];
    });
    const shaded = this.#shade.draw({
      view: f.view,
      want: f.want,
      lights: f.lights,
      casters,
      w,
      h,
      rich: f.rich,
    });
    if (!f.rich && this.#after) {
      // The device turned out to be slow: it needs the room these sheets take.
      this.#after.close();
      this.#after = null;
    }
    const after = this.#more(f.rich) ? this.#after : null;
    const deep = after?.sheet.open(w, h) === true;
    if (!deep) {
      // Until all of it is ready the calm table is drawn once more, not left half made.
      if (f.rich) this.#wanting = true;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
    }
    gl.clearColor(0.008, 0.006, 0.01, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    this.#begin(f, w, h, deep, shaded);
    this.#pieces(f, deep);
    if (deep && f.want.weather && !f.calm)
      this.#air?.draw(f.want.weather, {
        view: f.view,
        light: this.#light(f),
        t: f.t % 4000,
        focus: f.focus,
        high: h,
        much: f.want.much ?? 1,
        paint: f.want.grain,
      });
    const bursts = this.#bursts?.ready ? this.#bursts : null;
    if (f.bursts.length) bursts?.draw(f.view, f.bursts, f.t, h);
    if (deep) after.show(w, h, f.calm ? 0 : f.t % 97, f.black);
    else this.#veil.draw(w, h, f.calm ? 0 : f.t % 97, f.black);
    return this.#wanting;
  }

  /** The same light for whatever stands or hangs on the table. */
  #light(f: Frame): (p: Program) => void {
    const gl = this.#gl;
    const lights = new Float32Array(20);
    f.lights.slice(0, 5).forEach((light, i) => {
      lights.set(light, i * 4);
    });
    const [flash, paint] = flashOf(f.bursts, f.t);
    return ({ u }) => {
      gl.uniform4fv(u('L'), lights);
      gl.uniform3f(u('A'), ...f.air);
      gl.uniform3f(u('W'), ...f.warm);
      gl.uniform3f(u('P0'), ...PAINTING);
      gl.uniform3f(u('P1'), ...f.shine);
      gl.uniform4f(u('B0'), ...flash);
      gl.uniform3f(u('B1'), ...paint);
    };
  }

  #begin(f: Frame, w: number, h: number, deep: boolean, shaded: boolean): void {
    const gl = this.#gl;
    const { program: piece, u } = this.#piece;
    gl.useProgram(piece);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix4fv(u('M'), false, f.view.m);
    gl.uniform3f(u('E'), ...f.view.eye);
    gl.uniform1f(u('t'), f.calm ? 1 : f.t % 1000);
    gl.uniform1f(u('F'), f.focus);
    gl.uniform1f(u('D'), f.soft);
    gl.uniform1i(u('T'), deep ? 16 : 6);
    gl.uniform1f(u('q0'), deep ? 1 : 0);
    gl.uniform1f(u('J'), f.flicker);
    gl.uniform2f(u('B'), 1 / w, 1 / h);
    gl.uniform1i(u('H'), 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, shaded ? this.#shade.sheet.id : null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, null);
    this.#light(f)(this.#piece);
    const [x, z, wide, deepness] = f.want.slab ?? [0, 0, 0, 0];
    gl.uniform4f(u('SL'), x, z, wide / 2, deepness / 2);
    for (let i = 0; i < 3; i += 1)
      gl.uniform4f(u(`FT[${String(i)}]`), ...(f.want.feet?.[i] ?? ([0, -99, 0, 1] as const)));
  }

  /** After mist or sparks the pieces go on with their own shader. */
  #again(): void {
    const gl = this.#gl;
    gl.useProgram(this.#piece.program);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  #pieces(f: Frame, deep: boolean): void {
    const flat = f.on.filter((it) => it.to.kind === 'flat');
    const tall = f.on.filter((it) => it.to.kind !== 'flat');
    flat.sort((a, b) => (a.to.z ?? 0) - (b.to.z ?? 0));
    const { want } = f;
    const mist = deep && want.mist?.much ? want.mist : null;
    const haze = (z: number | 'wood', much?: number) => {
      if (!mist || !this.#mist) return;
      this.#mist.begin(f.view, this.#light(f), f.calm ? 0 : f.t % 5000);
      this.#mist.sheet(mist, z, much);
      this.#again();
    };
    // The wood first, then what it gives back, then what lies on it.
    const wood = (it: Standing) => (it.to.z ?? 0) < -1;
    for (const it of flat) if (it.to.kind === 'flat' && wood(it)) this.#flat(it, it.to, 'wood');
    if (want.gloss && deep) for (const it of tall) this.#mirror(f, it, want.gloss);
    if (mist?.low) haze('wood');
    for (const it of flat) if (it.to.kind === 'flat' && !wood(it)) this.#flat(it, it.to, 'laid');
    if (f.bursts.length && this.#bursts?.ready) {
      this.#bursts.rings(f.view, f.bursts, f.t);
      this.#again();
    }
    tall.sort((a, b) => a.pos[2] - b.pos[2] || (a.to.z ?? 0) - (b.to.z ?? 0));
    const behind = (it: Standing) =>
      it.to.kind === 'panel' || (it.to.kind === 'tall' && it.to.altar);
    for (const it of tall) if (behind(it)) this.#one(f, it);
    haze(-3.9);
    if (!mist?.low) haze(-2.75, 0.8);
    for (const it of tall) if (!behind(it)) this.#one(f, it);
    if (!mist?.low) haze(0.7, 0.5);
    if (deep) this.#halos(f, tall);
  }

  #one(f: Frame, it: Standing): void {
    if (it.to.kind === 'panel') {
      this.#panel(f, it, it.to);
      return;
    }
    if (it.to.kind !== 'tall') return;
    const p = it.to;
    const texture = this.texture(p.art);
    if (!texture) return;
    const { C, U, V, n } = stands(f.view, it, p, texture);
    const struck = it.jolt > 0 && size(it.flare) > 0;
    this.#quad(p.altar ? 'altar' : 'stands', texture, C, U, V, {
      a: it.a,
      n,
      uv: p.uv,
      glow: p.glow ?? 0.04,
      relief: p.altar ? 1.15 : 0.85,
      burns: p.lamp !== undefined,
      cut: p.altar,
      tint: struck ? mul(it.flare, it.jolt * it.jolt) : undefined,
    });
  }

  /** Round every flame the air itself shines a little. */
  #halos(f: Frame, tall: readonly Standing[]): void {
    const bright = 0.34 * (1 + f.flicker * 1.6);
    for (const it of tall) {
      if (it.to.kind !== 'tall' || it.to.lamp === undefined) continue;
      const texture = this.texture(it.to.art);
      if (!texture) continue;
      const { C, U, V } = stands(f.view, it, it.to, texture);
      for (const [x, y, r] of texture.facts.lamps) {
        const s = Math.min(3.4, 0.7 + r * it.h * 5);
        const at = add(add(add(C, U, x - 0.5), V, y), [0, -s / 2, 0.02]);
        this.#quad('halo', null, at, mul(f.view.right, s), [0, s, 0], {
          tint: mul(f.warm, bright * it.a),
        });
      }
    }
  }

  /** What stands on the varnished wood is seen in it upside down, soft and dim. */
  #mirror(f: Frame, it: Standing, gloss: number): void {
    const p = it.to;
    if (p.kind === 'panel') {
      this.#panel(f, it, p, gloss * 1.25);
      return;
    }
    if (p.kind !== 'tall' || p.ground || it.lie > 0.05) return;
    const texture = this.texture(p.art);
    if (!texture) return;
    const { U, V, C } = stands(f.view, it, p, texture);
    this.#quad('mirror', texture, [C[0], Math.max(0, -C[1]) * 0.4, C[2]], U, [0, -V[1], 0], {
      a: it.a * gloss,
      n: [0, 0.3, 1],
      uv: p.uv,
      cut: p.altar,
      glow: p.glow ?? 0.04,
    });
  }

  #flat(it: Standing, p: Flat, kind: Kind): void {
    if (p.ring) {
      this.#quad('ring', null, add(it.pos, [0, 0, p.h / 2]), [p.w, 0, 0], [0, 0, -p.h], {
        tint: p.ring,
        a: it.a,
        n: UP,
      });
      return;
    }
    const texture = this.texture(p.art, p.uv !== undefined);
    if (!texture) return;
    const [c, s] = [Math.cos(p.turn ?? 0), Math.sin(p.turn ?? 0)];
    const V: Vec3 = [p.h * s, 0, -p.h * c];
    this.#quad(kind, texture, add(it.pos, V, -0.5), [p.w * c, 0, p.w * s], V, {
      n: UP,
      a: it.a,
      relief: kind === 'wood' ? 0.45 : 0.5,
      grid: p.grid,
      cells: p.cells,
      mark: p.mark,
      uv: p.uv,
      glow: p.glow,
    });
  }

  /** A picture in the altarpiece: the new one comes through the old. */
  #panel(f: Frame, it: Standing, p: Panel, gloss = 0): void {
    // A painting breathes: the eye goes a little into it and back.
    const deep = p.alive && !f.calm ? 0.05 : 0;
    const near = deep * (0.5 - 0.5 * Math.cos(f.t * 0.09));
    const drift = deep * 0.4 * Math.sin(f.t * 0.061);
    const hang = (panel: Panel, art: string, a: number, past?: Vec3) => {
      const texture = this.texture(art);
      if (!texture) return;
      const window = framed(texture.size, past ? { ...panel, whole: undefined } : panel);
      const cut = window.whole && texture.facts.bare > CUT_OUT;
      // A thing is held up before the place it was found in, not before the dark.
      if (cut && panel.behind) hang(panel, panel.behind, a, GROUND);
      const U = mul(panel.along ?? [1, 0, 0], panel.w);
      const more = {
        uv: breathed(window, near, drift),
        glow: panel.glow ?? 0.6,
        past: past ?? (window.whole ? (cut ? ENDS : GOES_ON) : undefined),
      };
      if (gloss) {
        const at: Vec3 = [it.pos[0], -it.pos[1], it.pos[2]];
        this.#quad('mirror', texture, at, U, [0, -panel.h, 0], { ...more, a: a * gloss });
      } else {
        const n: Vec3 = [-U[2] / panel.w, 0, U[0] / panel.w];
        this.#quad('painting', texture, it.pos, U, [0, panel.h, 0], { ...more, a, n });
      }
    };
    if (it.was && it.m < 1) hang(it.was, it.was.art, it.a);
    hang(p, p.art, it.a * (it.was ? it.m * it.m * (3 - 2 * it.m) : 1));
  }

  #quad(kind: Kind, texture: Texture | null, C: Vec3, U: Vec3, V: Vec3, o: Quad): void {
    const gl = this.#gl;
    const u = this.#piece.u;
    if (texture) gl.bindTexture(gl.TEXTURE_2D, texture.id);
    gl.uniform1i(u('k'), KIND[kind]);
    gl.uniform3f(u('C'), ...C);
    gl.uniform3f(u('U'), ...U);
    gl.uniform3f(u('V'), ...V);
    gl.uniform4f(u('X'), ...(o.uv ?? ([0, 0, 1, 1] as const)));
    gl.uniform2f(u('S'), ...(texture?.size ?? ([64, 64] as const)));
    gl.uniform3f(u('N'), ...(o.n ?? ([0, 0, 1] as const)));
    gl.uniform1f(u('O'), o.a ?? 1);
    gl.uniform1f(u('G'), o.glow ?? 0);
    gl.uniform1f(u('R'), o.relief ?? 0);
    const flames = o.burns && texture ? texture.facts.lamps : [];
    gl.uniform1i(u('FL'), flames.length);
    flames.forEach((flame, i) => {
      gl.uniform3f(u(`LP[${String(i)}]`), ...flame);
    });
    gl.uniform1f(u('SH'), texture ? texture.size[0] / texture.size[1] : 1);
    gl.uniform1f(u('EX'), texture ? used(kind, texture.facts.light) : 1);
    gl.uniform3f(u('K'), ...(o.tint ?? DARK));
    gl.uniform3f(u('GO'), ...(o.past ?? DARK));
    gl.uniform1f(u('Z'), o.grid ?? 0);
    gl.uniform2f(u('Y'), ...(o.cells ?? ([1, 1] as const)));
    const mark = o.mark;
    gl.uniform4f(u('Q'), mark?.[0] ?? 0, mark?.[1] ?? 0, mark ? 1 : 0, o.cut ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  close(): void {
    this.#shade.sheet.close();
    this.#after?.close();
  }
}
