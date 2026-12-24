import type { View } from './camera.ts';
import { program, type Program } from './gl.ts';
import type { Vec3, Vec4 } from './vec.ts';

/**
 * What a deed of the fight looks like for a moment: sparks fly from a blow, dust rises where a
 * figure falls, light goes up from one who is healed, a ring runs over the board where a spell
 * lies. A burst is a start and an age; every grain's way follows from its number.
 */
export type BurstKind = 'blow' | 'fall' | 'mend' | 'spell' | 'turn';
export interface Burst {
  readonly kind: BurstKind;
  readonly at: Vec3;
  /** Where a blow comes from; the sparks fly on that way. */
  readonly push: Vec3;
  readonly began: number;
  readonly paint: Vec3;
}
interface Manner {
  readonly n: number;
  readonly k: number;
  /** Seconds it lasts. */
  readonly long: number;
  /** The light it throws: how strong, and how high over the foot. */
  readonly flash: number;
  readonly ring: number;
}
export const MANNERS: Readonly<Record<BurstKind, Manner>> = {
  blow: { n: 90, k: 0, long: 1.1, flash: 5.2, ring: 0 },
  fall: { n: 70, k: 1, long: 1.8, flash: 0, ring: 0 },
  mend: { n: 60, k: 2, long: 2.4, flash: 1.3, ring: 0.3 },
  spell: { n: 46, k: 3, long: 2.0, flash: 1.4, ring: 0.4 },
  turn: { n: 0, k: 4, long: 1.2, flash: 0.9, ring: 0.45 },
};
const VERT = `#version 300 es
precision highp float;uniform mat4 M;uniform vec3 C,D,E;uniform float q,H,s;uniform int k;out float a;out float n;
float h(float n){return fract(sin(n*91.7+s*13.1)*43758.5453);}
void main(){float i=float(gl_VertexID),r=h(i),e=h(i+41.),f=h(i+77.),p=h(i+113.),w=r*6.2832;vec3 x=C;float z=.03,l=1.;
 if(k==0){float v=1.6+3.6*e,g=q*1.1;vec3 d=normalize(vec3(cos(w)*.8,.35+f*1.1,sin(w)*.8)+D*1.1);
  x+=d*v*(1.-exp(-g*3.))/2.1-vec3(0.,2.6*g*g,0.);x.y=max(C.y+.02,x.y);z=.016+.03*f;l=pow(1.-q,1.6)*(1.-smoothstep(.55+.45*p,1.,q));}
 else if(k==1){float v=.5+1.5*e;x+=vec3(cos(w),0.,sin(w)*.8)*v*(1.-exp(-q*4.5))+vec3(0.,(.1+.55*f)*(1.-exp(-q*3.)),0.);z=.10+.24*f;l=smoothstep(0.,.08,q)*pow(1.-q,1.5)*.3;}
 else if(k==2){float g=fract(q*.7+r*.35);x+=vec3(cos(w+q*3.)*(.25+.45*e),g*2.7,sin(w+q*3.)*(.25+.45*e)*.8);z=.02+.035*f;l=smoothstep(0.,.12,g)*(1.-smoothstep(.55,1.,g))*smoothstep(0.,.1,q)*smoothstep(1.,.7,q);}
 else{float g=w+q*4.;x+=vec3(cos(g)*(1.15-.55*q),.15+e*1.9*q,sin(g)*(1.15-.55*q)*.9);z=.02+.03*f;l=smoothstep(0.,.1,q)*pow(1.-q,.8);}
 gl_Position=M*vec4(x,1.);gl_PointSize=clamp(z/distance(x,E)*H*2.,1.,H*.12);a=l;n=float(k);}`;
const FRAG = `#version 300 es
precision highp float;in float a,n;uniform vec3 K;out vec4 o;
void main(){float d=length(gl_PointCoord*2.-1.),f=pow(max(0.,1.-d),n>.5&&n<1.5?1.1:1.8)*a;
 o=n>.5&&n<1.5?vec4(K*f*.8,f):vec4(K*f*3.2+vec3(f*f*1.6),f*.1);}`;
const RING_VERT = `#version 300 es
in vec2 a;uniform mat4 M;uniform vec3 C;uniform float r;out vec2 g;
void main(){g=a*2.-1.;gl_Position=M*vec4(C+vec3(g.x*r,.02,g.y*r),1.);}`;
const RING_FRAG = `#version 300 es
precision highp float;in vec2 g;uniform vec3 K;uniform float q,O;out vec4 o;
void main(){float d=length(g),f=exp(-pow((d-.82)*13.,2.))+exp(-pow((d-.72)*5.,2.))*.28;o=vec4(K*f*pow(1.-q,1.7)*O*1.7*step(d,1.),0.);}`;

export class Bursts {
  readonly #gl: WebGL2RenderingContext;
  readonly #grains: Program;
  readonly #ring: Program;

  get ready(): boolean {
    return this.#grains.ready() && this.#ring.ready();
  }

  constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#grains = program(gl, VERT, FRAG);
    this.#ring = program(gl, RING_VERT, RING_FRAG);
  }

  /** The rings on the board: drawn before the figures. */
  rings(view: View, all: readonly Burst[], t: number): void {
    const gl = this.#gl;
    const { program: made, u } = this.#ring;
    gl.useProgram(made);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix4fv(u('M'), false, view.m);
    for (const burst of all) {
      const manner = MANNERS[burst.kind];
      const q = (t - burst.began) / manner.long;
      if (!manner.ring || q < 0 || q > 1) continue;
      gl.uniform3f(u('C'), ...burst.at);
      gl.uniform1f(u('r'), 0.4 + 2.1 * (1 - Math.exp(-q * 3.4)));
      gl.uniform1f(u('q'), q);
      gl.uniform1f(u('O'), manner.ring);
      gl.uniform3f(u('K'), ...burst.paint);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  draw(view: View, all: readonly Burst[], t: number, high: number): void {
    const gl = this.#gl;
    const { program: made, u } = this.#grains;
    gl.useProgram(made);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix4fv(u('M'), false, view.m);
    gl.uniform3f(u('E'), ...view.eye);
    gl.uniform1f(u('H'), high * 1.7);
    gl.disableVertexAttribArray(0);
    for (const burst of all) {
      const manner = MANNERS[burst.kind];
      const q = (t - burst.began) / manner.long;
      if (!manner.n || q < 0 || q > 1) continue;
      gl.uniform3f(u('C'), ...burst.at);
      gl.uniform3f(u('D'), ...burst.push);
      gl.uniform3f(u('K'), ...burst.paint);
      gl.uniform1f(u('q'), q);
      gl.uniform1f(u('s'), burst.began % 17);
      gl.uniform1i(u('k'), manner.k);
      gl.drawArrays(gl.POINTS, 0, manner.n);
    }
    gl.enableVertexAttribArray(0);
  }
}

/** The light the bursts throw together: where, how strong, and its colour. */
export function flashOf(all: readonly Burst[], t: number): readonly [Vec4, Vec3] {
  let [best, at, paint]: [number, Vec3, Vec3] = [0, [0, 0, 0], [0, 0, 0]];
  for (const burst of all) {
    const manner = MANNERS[burst.kind];
    const q = (t - burst.began) / manner.long;
    if (q < 0 || q > 1) continue;
    const now =
      manner.flash * (burst.kind === 'blow' ? Math.exp(-q * 7) : Math.sin(Math.PI * q ** 0.6));
    if (now > best) [best, at, paint] = [now, burst.at, burst.paint];
  }
  return [[at[0], at[1] + 1.1, at[2] + 0.5, best], paint];
}
