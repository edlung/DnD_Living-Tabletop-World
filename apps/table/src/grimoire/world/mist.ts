import type { View } from './camera.ts';
import { program, type Program } from './gl.ts';
import type { Mist as Drift } from './pieces.ts';
import { LIT } from './shaders.ts';
import type { Vec3 } from './vec.ts';

/**
 * Mist, smoke or haze over the wood: sheets of cloud one behind the other between the altarpiece
 * and the eye, and one lying on the wood round a board. The lamps and the painting light it.
 */
const VERT = `#version 300 es
in vec2 a;uniform mat4 M;uniform vec3 C,U,V;out vec2 g;out vec3 w;
void main(){vec3 p=C+U*(a.x-.5)+V*a.y;g=a;w=p;gl_Position=M*vec4(p,1.);}`;
const FRAG = `#version 300 es
precision highp float;in vec2 g;in vec3 w;out vec4 o;
uniform sampler2D P;uniform vec4 L[5],B0;uniform vec3 A,W,K,P0,P1,B1;uniform float O,t,Z;uniform int k;
${LIT}
void main(){vec2 q=k==0?vec2(w.x*.052,w.y*.115):w.xz*.055;
 float n=texture(P,q+vec2(t*.0061+Z,-t*.0024)).r*.62+texture(P,q*2.3+vec2(-t*.0093,Z*3.1-t*.0051)).r*.38;
 float f=smoothstep(.36,.86,n);
 f*=k==0?pow(max(0.,1.-g.y),1.5)*smoothstep(0.,.34,g.y)*1.5*smoothstep(0.,.16,g.x)*smoothstep(1.,.84,g.x)
        :smoothstep(0.,.2,g.x)*smoothstep(1.,.8,g.x)*smoothstep(0.,.2,g.y)*smoothstep(1.,.8,g.y);
 f*=O;o=vec4(lit(w)*K*f*.62,f*.72);}`;

/** Clouds that repeat without a seam: four sizes of soft spots laid over each other. */
export function clouds(side: number): Uint8Array {
  const out = new Float32Array(side * side);
  let [amp, all] = [1, 0];
  let state = 7;
  const next = (): number => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  for (const cells of [4, 8, 16, 32]) {
    const grid = Array.from({ length: cells * cells }, next);
    const at = (x: number, y: number): number => grid[(y % cells) * cells + (x % cells)] ?? 0;
    const soft = (v: number): number => v * v * (3 - 2 * v);
    for (let y = 0; y < side; y += 1)
      for (let x = 0; x < side; x += 1) {
        const [fx, fy] = [(x / side) * cells, (y / side) * cells];
        const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
        const [kx, ky] = [soft(fx - ix), soft(fy - iy)];
        const top = at(ix, iy) * (1 - kx) + at(ix + 1, iy) * kx;
        const low = at(ix, iy + 1) * (1 - kx) + at(ix + 1, iy + 1) * kx;
        out[y * side + x] = (out[y * side + x] ?? 0) + (top * (1 - ky) + low * ky) * amp;
      }
    all += amp;
    amp *= 0.55;
  }
  return Uint8Array.from(out, (v) => Math.round((v / all) * 255));
}

/** Every table's mist is of the same clouds. */
let sky: Uint8Array | null = null;

export class Mist {
  readonly #gl: WebGL2RenderingContext;
  readonly #program: Program;
  readonly #cloud: WebGLTexture;

  get ready(): boolean {
    return this.#program.ready();
  }

  constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#program = program(gl, VERT, FRAG);
    this.#cloud = gl.createTexture();
    const side = 256;
    sky ??= clouds(side);
    gl.bindTexture(gl.TEXTURE_2D, this.#cloud);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, side, side, 0, gl.RED, gl.UNSIGNED_BYTE, clouds(side));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }

  /** Begins to draw mist: the light is the same as for the pieces (`light` sets it). */
  begin(view: View, light: (p: Program) => void, t: number): void {
    const gl = this.#gl;
    gl.useProgram(this.#program.program);
    gl.uniformMatrix4fv(this.#program.u('M'), false, view.m);
    gl.uniform1f(this.#program.u('t'), t);
    light(this.#program);
    gl.bindTexture(gl.TEXTURE_2D, this.#cloud);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** One sheet: standing at `z`, or lying on the wood. */
  sheet(drift: Drift, z: number | 'wood', much = 1): void {
    const gl = this.#gl;
    const u = this.#program.u;
    const lies = z === 'wood';
    const [C, U, V]: readonly [Vec3, Vec3, Vec3] = lies
      ? [
          [0, 0.02, 12],
          [30, 0, 0],
          [0, 0, -19],
        ]
      : [
          [0, -0.5, z],
          [27, 0, 0],
          [0, drift.high, 0],
        ];
    gl.uniform3f(u('C'), ...C);
    gl.uniform3f(u('U'), ...U);
    gl.uniform3f(u('V'), ...V);
    gl.uniform3f(u('K'), ...drift.paint);
    gl.uniform1f(u('O'), drift.much * much);
    gl.uniform1f(u('Z'), lies ? 0.37 : z * 0.173);
    gl.uniform1i(u('k'), lies ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
