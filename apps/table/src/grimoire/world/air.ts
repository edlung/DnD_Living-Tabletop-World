import type { View } from './camera.ts';
import { program, type Program } from './gl.ts';
import { LIT } from './shaders.ts';
import type { Vec3 } from './vec.ts';

/**
 * Motes in the candlelight, ash, snow, rain, petals, fireflies, sparks or bubbles. A grain is a
 * number; where it is follows from that and the time. Near and far ones are soft, as in a lens.
 */
const AIR_VERT = `#version 300 es
precision highp float;uniform mat4 M;uniform vec3 E,F0,T0;uniform vec4 L[5],G,B0;uniform vec3 W,A,P0,P1,B1;uniform float t,F,H;uniform int k;out float a;out float r;out vec3 c;flat out float m;
float h(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
${LIT}
void main(){float i=float(gl_VertexID);vec4 s=vec4(h(i),h(i+31.),h(i+57.),h(i+83.));float v=.55+.9*s.w;
 vec3 q=s.xyz+vec3(G.y*sin(t*.23*v+s.x*40.),-G.x*t*v,G.y*cos(t*.19*v+s.z*40.))/(T0-F0);
 q=fract(q);vec3 p=F0+q*(T0-F0);if(k>=4)p.x+=G.y*sin(t*1.3*v+s.y*20.);
 gl_Position=M*vec4(p,1.);float d=distance(p,E),o=clamp(abs(d-F)/F*1.5,0.,1.);
 float z=G.z*(.5+s.w)/d*H;gl_PointSize=min(z*(1.+o*(k==3?.4:3.4)),H*.09);
 float edge=smoothstep(0.,.12,q.y)*smoothstep(1.,.86,q.y)*smoothstep(0.,.1,q.x)*smoothstep(1.,.9,q.x);
 vec3 l=lit(p)*.5;
 if(k==5)l=vec3(.35+.65*pow(.5+.5*sin(t*(.7+s.x)+s.y*30.),6.))*2.6;if(k==6)l=vec3(2.8*(1.-q.y));
 c=l;m=s.x*6.28+t*(k==4?.9*(s.w-.4):0.);r=float(k);a=G.w*edge/(1.+o*o*(k==3?1.:7.));}`;
const AIR_FRAG = `#version 300 es
precision highp float;in float a;in float r;in vec3 c;flat in float m;uniform vec3 K;out vec4 o;
void main(){vec2 q=gl_PointCoord*2.-1.;float d=length(q),f;
 if(r>2.5&&r<3.5)f=smoothstep(.09,.0,abs(q.x+q.y*.10))*smoothstep(1.,.2,abs(q.y));
 else if(r>3.5&&r<4.5){float s=sin(m),e=cos(m);q=mat2(e,-s,s,e)*q;f=smoothstep(1.,.8,length(q*vec2(1.,2.1+q.x)));}
 else if(r>6.5)f=smoothstep(1.,.9,d)*(.16+smoothstep(.62,.92,d));
 else f=pow(max(0.,1.-d),1.4);
 float n=f*a;o=vec4(K*c*n,r>3.5&&r<4.5||r>.5&&r<2.5?n:n*.12);}`;

/** What hangs in the air over the table; each campaign has its own (`looks/dresses.ts`). */
export type AirKind =
  'dust' | 'ash' | 'snow' | 'rain' | 'petals' | 'fireflies' | 'sparks' | 'bubbles';

interface Weather {
  readonly n: number;
  readonly kind: number;
  /** How fast it falls, how far it wanders, a grain's size, how plain it is seen. */
  readonly go: readonly [number, number, number, number];
  readonly paint: Vec3;
}
const WEATHER: Readonly<Record<AirKind, Weather>> = {
  dust: { n: 210, kind: 0, go: [0.05, 0.9, 0.03, 1.5], paint: [1, 0.9, 0.74] },
  ash: { n: 120, kind: 1, go: [0.22, 0.8, 0.026, 0.62], paint: [0.62, 0.58, 0.55] },
  snow: { n: 170, kind: 2, go: [0.42, 0.9, 0.032, 0.8], paint: [0.92, 0.95, 1] },
  rain: { n: 150, kind: 3, go: [8.5, 0, 0.34, 0.3], paint: [0.62, 0.72, 0.85] },
  petals: { n: 46, kind: 4, go: [0.34, 0.8, 0.075, 0.85], paint: [1, 0.72, 0.76] },
  fireflies: { n: 60, kind: 5, go: [-0.03, 1.5, 0.03, 0.85], paint: [0.78, 0.95, 0.42] },
  sparks: { n: 90, kind: 6, go: [-0.7, 0.5, 0.022, 0.95], paint: [1, 0.5, 0.16] },
  bubbles: { n: 52, kind: 7, go: [-0.42, 0.5, 0.075, 0.7], paint: [0.7, 0.95, 1] },
};
/** The room the grains fill: over the table, before the altarpiece. */
const FROM: Vec3 = [-10.5, 0, -4.6];
const TO: Vec3 = [10.5, 8.6, 6.4];

export class Air {
  readonly #gl: WebGL2RenderingContext;
  readonly #program: Program;

  get ready(): boolean {
    return this.#program.ready();
  }

  constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#program = program(gl, AIR_VERT, AIR_FRAG);
  }

  draw(
    kind: AirKind,
    o: {
      readonly view: View;
      /** Sets the same light as falls on the pieces. */
      readonly light: (p: Program) => void;
      readonly t: number;
      /** How far the eye's focus lies. */
      readonly focus: number;
      /** The glass's height in its own points. */
      readonly high: number;
      readonly much: number;
      /** A paint of the campaign's own, say of its blossom. */
      readonly paint?: Vec3 | undefined;
    },
  ): void {
    const gl = this.#gl;
    const { program: shaders, u } = this.#program;
    const w = WEATHER[kind];
    gl.useProgram(shaders);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix4fv(u('M'), false, o.view.m);
    gl.uniform3f(u('E'), ...o.view.eye);
    gl.uniform3f(u('F0'), ...FROM);
    gl.uniform3f(u('T0'), ...TO);
    o.light(this.#program);
    gl.uniform4f(u('G'), w.go[0], w.go[1], w.go[2], w.go[3] * o.much);
    gl.uniform3f(u('K'), ...(o.paint ?? w.paint));
    gl.uniform1f(u('t'), o.t);
    gl.uniform1f(u('F'), o.focus);
    gl.uniform1f(u('H'), o.high * 1.7);
    gl.uniform1i(u('k'), w.kind);
    // A grain has no corner of its own: its number alone says where it is.
    gl.disableVertexAttribArray(0);
    gl.drawArrays(gl.POINTS, 0, w.n);
    gl.enableVertexAttribArray(0);
  }
}
