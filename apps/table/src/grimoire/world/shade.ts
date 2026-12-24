import type { View } from './camera.ts';
import { program, Sheet, type Program } from './gl.ts';
import type { Setting, Tall } from './pieces.ts';
import { base, stands, type Standing } from './standing.ts';
import type { Texture } from './textures.ts';
import { add, cross, mul, size, sub, unit, type Vec3, type Vec4 } from './vec.ts';

/**
 * What the lamps do not reach. Each of the first three lamps has a colour of the sheet to itself:
 * where a figure stands before that lamp, its light alone is missing (`PIECE_FRAG`), and two
 * shadows never make black. The fourth keeps the dark close under every foot. A figure turns its
 * whole shape to each lamp; its shadow is sharp at the foot and soft far away, and climbs the
 * altarpiece when it reaches it.
 */
const VERT = `#version 300 es
in vec2 a;uniform mat4 M;uniform vec3 C,U,V,L;uniform vec4 G;uniform vec2 F;out vec4 s;out vec2 g,u;
void main(){g=a;u=vec2(F.x>0.?a.x:1.-a.x,1.-a.y);vec4 p=vec4(C+U*(a.x-.5)+V*a.y,1.);
 if(F.y>.5)p=dot(G,vec4(L,1.))*p-dot(G,p)*vec4(L,1.);
 s=p;gl_Position=M*p;}`;
const FRAG = `#version 300 es
precision highp float;in vec4 s;in vec2 g,u;out vec4 o;
uniform sampler2D P;uniform vec2 S;uniform vec3 C;uniform vec4 R;uniform float O,W;uniform int k,T;
void main(){float n=0.;
 if(k==0||k==1){vec3 w=s.xyz/s.w;
  if(k==0?w.z<W:w.y<0.)discard;
  float z=1.4+g.y*3.4+(k==1?1.6:0.),r=exp2(z)*.75;
  for(int i=0;i<T;i++){float q=(float(i)+.5)/float(T),a=float(i)*2.399963;n+=textureLod(P,u+vec2(cos(a),sin(a))*sqrt(q)*r/S,max(0.,z-1.3)).a;}
  n/=float(T);vec2 e=smoothstep(vec2(0.),vec2(.06),g)*smoothstep(vec2(0.),vec2(.06),1.-g);n*=e.x*max(e.y,step(g.y,.5));
  n*=k==1?R.x:1.-smoothstep(R.x*.35,R.x,distance(w.xz,C.xz));
 }else{vec2 q=(g-.5)*2.;float r=length(q);n=1.-smoothstep(.40,1.,r);n*=n*.6+.4;}
 o=vec4(n*O);}`;

export interface Caster {
  readonly it: Standing;
  readonly p: Tall;
  readonly texture: Texture;
}
export interface Shades {
  readonly view: View;
  readonly want: Setting;
  readonly lights: readonly Vec4[];
  readonly casters: readonly Caster[];
  /** The glass the shades are for. */
  readonly w: number;
  readonly h: number;
  readonly rich: boolean;
}

export class Shade {
  readonly #gl: WebGL2RenderingContext;
  readonly #program: Program;
  readonly sheet: Sheet;

  constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#program = program(gl, VERT, FRAG);
    this.sheet = new Sheet(gl);
  }

  /** Draws every shadow of the moment; false when the device has no sheet to draw them on. */
  draw(o: Shades): boolean {
    const gl = this.#gl;
    const k = o.rich ? 0.5 : 0.3;
    if (!this.sheet.open(Math.max(2, Math.round(o.w * k)), Math.max(2, Math.round(o.h * k))))
      return false;
    gl.colorMask(true, true, true, true);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    const { program: made, u } = this.#program;
    gl.useProgram(made);
    gl.uniformMatrix4fv(u('M'), false, o.view.m);
    gl.uniform1i(u('T'), o.rich ? 12 : 5);
    const wall = o.want.wall ?? -99;
    gl.uniform1f(u('W'), wall);
    this.#close(o);
    for (const { it, p, texture } of o.casters) {
      if (!p.shade) continue;
      const plane = stands(o.view, it, p, texture);
      const ground = p.ground ?? 0;
      o.lights.slice(0, 3).forEach((light, i) => {
        if (light[3] <= 0 || (p.shade === 1 && i > 1 && it.h < 1)) return;
        const from: Vec3 = [light[0], light[1], light[2]];
        const way = sub(it.at, from);
        const off = Math.hypot(way[0], way[2]);
        gl.colorMask(i === 0, i === 1, i === 2, false);
        const lies = it.lie > 0.4;
        const across = lies ? plane.U : mul(unit(cross([way[0], 0, way[2]], [0, -1, 0])), 1);
        const w = size(plane.U);
        // As painted, a figure looks the way its picture does, whichever lamp it stands before.
        const turned = across[0] * plane.U[0] + across[2] * plane.U[2] < 0;
        const U = lies ? plane.U : mul(across, w);
        const V: Vec3 = lies ? plane.V : [0, it.h, 0];
        const C: Vec3 = lies ? plane.C : [it.at[0], it.at[1] - it.h * 0.03, it.at[2]];
        const reach = Math.min(i === 2 ? 6 : 3.6, it.h * 1.2 + off * 0.3);
        const cast = (kind: 0 | 1, G: Vec4, much: number, far: number) => {
          gl.bindTexture(gl.TEXTURE_2D, texture.id);
          gl.uniform2f(u('S'), ...texture.size);
          gl.uniform2f(u('F'), !lies && turned ? -1 : 1, 1);
          gl.uniform3f(u('L'), ...from);
          gl.uniform4f(u('G'), ...G);
          this.#quad(kind, C, U, V, much, [far, 0, 0, 0]);
        };
        cast(0, [0, 1, 0, -(ground + 0.004)], 0.86 * it.a, reach);
        // The front lamp puts them on the altarpiece as well.
        if (i === 2 && o.want.wall !== undefined && it.at[2] > wall + 0.6 && it.at[2] < light[2])
          cast(1, [0, 0, 1, -(wall + 0.02)], 0.62 * it.a, 1);
      });
    }
    gl.colorMask(true, true, true, true);
    gl.blendEquation(gl.FUNC_ADD);
    return true;
  }

  /** The dark that no lamp makes, under every foot. */
  #close(o: Shades): void {
    const gl = this.#gl;
    const u = this.#program.u;
    gl.colorMask(false, false, false, true);
    gl.uniform2f(u('F'), 1, 0);
    for (const { it, p, texture } of o.casters) {
      const ground = p.ground ?? 0;
      const r = base(it, texture) * (it.lie > 0.4 ? 2.4 : 2.05);
      const up = Math.max(0, it.at[1] - ground);
      const deep = 0.78;
      const C: Vec3 = add([it.at[0], ground + 0.004, it.at[2]], [0, 0, r * deep]);
      const much = it.a * Math.max(0, 1 - up * 0.9);
      this.#quad(2, C, [r * 2, 0, 0], [0, 0, -r * 2 * deep], much, [0, 0, 0, 0]);
    }
  }

  #quad(kind: number, C: Vec3, U: Vec3, V: Vec3, much: number, R: Vec4): void {
    const gl = this.#gl;
    const u = this.#program.u;
    gl.uniform1i(u('k'), kind);
    gl.uniform3f(u('C'), ...C);
    gl.uniform3f(u('U'), ...U);
    gl.uniform3f(u('V'), ...V);
    gl.uniform4f(u('R'), ...R);
    gl.uniform1f(u('O'), much);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
