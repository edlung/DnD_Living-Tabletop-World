import { program, Sheet, type Program } from './gl.ts';
import { VEIL_VERT } from './shaders.ts';

/**
 * The glass the table is seen through: bright places bleed a soft light round them, too bright ones
 * burn out as on a photograph, the edge is dark, and the curtain falls over all of it.
 */
const FULL = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0.,1.);}`;
/** Half as large each time, five points for one; the first keeps only what shines. */
const DOWN = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D P;uniform vec2 S;uniform float K;
vec3 at(vec2 d){vec3 c=texture(P,v+d*S).rgb;if(K>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(K,K+.55,l);c=min(c,vec3(2.4));}return c;}
void main(){o=vec4((at(vec2(0.))*4.+at(vec2(-1.,-1.))+at(vec2(1.,-1.))+at(vec2(-1.,1.))+at(vec2(1.,1.)))/8.,1.);}`;
const RISE = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D P;uniform vec2 S;uniform float K;
vec3 at(float x,float y){return texture(P,v+vec2(x,y)*S).rgb;}
void main(){o=vec4((at(-2.,0.)+at(2.,0.)+at(0.,-2.)+at(0.,2.)+(at(-1.,1.)+at(1.,1.)+at(-1.,-1.)+at(1.,-1.))*2.)/12.*K,1.);}`;
const GLASS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D P,H;uniform vec2 R;uniform float t,B,K;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec3 x=texture(P,v).rgb+texture(H,v).rgb*K;
 x=x/(1.+max(0.,max(x.r,max(x.g,x.b))-.72)*.55);
 // The dark leans to blue, the light to fire.
 float l=dot(x,vec3(.3,.55,.15));x=mix(x*vec3(.94,.98,1.07),x*vec3(1.03,1.,.95),smoothstep(.04,.42,l));
 x=mix(x,x*x*(3.-2.*x),.12);
 vec2 p=v-.5;float e=smoothstep(.30,1.02,length(p*vec2(1.,1.12)));
 x*=1.-clamp(e*.9+B,0.,1.);
 // A grain finer than the eye keeps the dark from falling into steps.
 o=vec4(max(x+(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.022*(1.-B),0.),1.);}`;

const STEPS = 5;

export class After {
  readonly #gl: WebGL2RenderingContext;
  readonly #down: Program;
  readonly #rise: Program;
  readonly #glass: Program;
  readonly #steps: readonly Sheet[];
  readonly sheet: Sheet;

  get ready(): boolean {
    return this.#down.ready() && this.#rise.ready() && this.#glass.ready();
  }

  constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#down = program(gl, FULL, DOWN);
    this.#rise = program(gl, FULL, RISE);
    this.#glass = program(gl, FULL, GLASS);
    this.sheet = new Sheet(gl, true);
    this.#steps = Array.from({ length: STEPS }, () => new Sheet(gl, true));
  }

  /** From the sheet to the glass. */
  show(w: number, h: number, t: number, black: number): void {
    const gl = this.#gl;
    gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.useProgram(this.#down.program);
    let from = this.sheet;
    this.#steps.forEach((step, i) => {
      const [sw, sh] = [Math.max(2, from.w >> 1), Math.max(2, from.h >> 1)];
      step.open(sw, sh);
      gl.bindTexture(gl.TEXTURE_2D, from.id);
      gl.uniform2f(this.#down.u('S'), 1 / sw / 2, 1 / sh / 2);
      gl.uniform1f(this.#down.u('K'), i ? 0 : 0.74);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      from = step;
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(this.#rise.program);
    for (let i = STEPS - 1; i > 0; i -= 1) {
      const [step, to] = [this.#steps[i], this.#steps[i - 1]];
      if (!step || !to) continue;
      to.open(to.w, to.h);
      gl.bindTexture(gl.TEXTURE_2D, step.id);
      gl.uniform2f(this.#rise.u('S'), 0.5 / step.w, 0.5 / step.h);
      gl.uniform1f(this.#rise.u('K'), 0.82);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    const { program: glass, u } = this.#glass;
    gl.useProgram(glass);
    gl.uniform1i(u('H'), 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.#steps[0]?.id ?? null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sheet.id);
    gl.uniform2f(u('R'), w, h);
    gl.uniform1f(u('t'), t);
    gl.uniform1f(u('B'), black);
    gl.uniform1f(u('K'), 0.26);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND);
  }

  close(): void {
    this.sheet.close();
    for (const step of this.#steps) step.close();
  }
}

/** For a device that draws straight on the glass: the dark round the edge, a grain, the curtain. */
export class Veil {
  readonly #gl: WebGL2RenderingContext;
  readonly #program: Program;

  constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#program = program(
      gl,
      VEIL_VERT,
      `#version 300 es
precision highp float;uniform vec2 R;uniform float t,B;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 p=gl_FragCoord.xy/R-.5;float v=smoothstep(.30,1.02,length(p*vec2(1.,1.12)));float g=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.035;
 o=vec4(vec3(.006,.004,.008)+max(g,0.),clamp(v*.86+B+abs(min(g,0.)),0.,1.));}`,
    );
  }

  draw(w: number, h: number, t: number, black: number): void {
    const gl = this.#gl;
    const { program: veil, u } = this.#program;
    gl.useProgram(veil);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform2f(u('R'), w, h);
    gl.uniform1f(u('t'), t);
    gl.uniform1f(u('B'), black);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
