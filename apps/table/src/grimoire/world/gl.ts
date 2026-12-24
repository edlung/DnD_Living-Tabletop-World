/** A compiled pair of shaders and the places of its uniforms, each asked for once. */
export interface Program {
  readonly program: WebGLProgram;
  readonly u: (name: string) => WebGLUniformLocation | null;
  /** The device has made it: asking for more before that would stop the page until it has. */
  readonly ready: () => boolean;
}

/** `COMPLETION_STATUS_KHR`: a device that makes shaders beside the page says when they are done. */
const DONE = 0x91b1;

export function program(gl: WebGL2RenderingContext, vert: string, frag: string): Program {
  const made = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) continue;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.bindAttribLocation(made, 0, 'a');
  gl.linkProgram(made);
  const found = new Map<string, WebGLUniformLocation | null>();
  const aside = gl.getExtension('KHR_parallel_shader_compile') !== null;
  let done = !aside;
  return {
    program: made,
    ready: () => {
      done ||= Boolean(gl.getProgramParameter(made, DONE));
      return done;
    },
    u: (name) => {
      if (!found.has(name)) found.set(name, gl.getUniformLocation(made, name));
      return found.get(name) ?? null;
    },
  };
}

/** There is no graphics card behind it: the processor draws every point itself. */
export function byProcessor(gl: WebGL2RenderingContext): boolean {
  const told = gl.getExtension('WEBGL_debug_renderer_info');
  const name: unknown = gl.getParameter(told ? told.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(name));
}

/** A sheet the table is drawn on before it comes to the glass. */
export class Sheet {
  readonly #gl: WebGL2RenderingContext;
  readonly #deep: boolean;
  #frame: WebGLFramebuffer | null = null;
  id: WebGLTexture | null = null;
  w = 0;
  h = 0;

  /** `deep`: light brighter than white is kept, where the device can. */
  constructor(gl: WebGL2RenderingContext, deep = false) {
    this.#gl = gl;
    this.#deep = deep;
  }

  /** Makes the sheet as large as asked and begins to draw on it; false when the device cannot. */
  open(w: number, h: number): boolean {
    const g = this.#gl;
    if (this.w !== w || this.h !== h) {
      this.close();
      this.id = g.createTexture();
      this.#frame = g.createFramebuffer();
      const kinds: readonly (readonly [number, number, number])[] = [
        ...(this.#deep && g.getExtension('EXT_color_buffer_float')
          ? ([[g.R11F_G11F_B10F, g.RGB, g.HALF_FLOAT]] as const)
          : []),
        ...(this.#deep && g.getExtension('EXT_color_buffer_half_float')
          ? ([[g.RGBA16F, g.RGBA, g.HALF_FLOAT]] as const)
          : []),
        [g.RGBA8, g.RGBA, g.UNSIGNED_BYTE],
      ];
      g.bindFramebuffer(g.FRAMEBUFFER, this.#frame);
      let whole = false;
      for (const [inner, format, type] of kinds) {
        g.bindTexture(g.TEXTURE_2D, this.id);
        g.texImage2D(g.TEXTURE_2D, 0, inner, w, h, 0, format, type, null);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
        g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.id, 0);
        whole = g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE;
        if (whole) break;
      }
      // A sheet is never read while it is drawn on.
      g.bindTexture(g.TEXTURE_2D, null);
      if (!whole) {
        this.close();
        return false;
      }
      this.w = w;
      this.h = h;
    }
    g.bindFramebuffer(g.FRAMEBUFFER, this.#frame);
    g.viewport(0, 0, w, h);
    return true;
  }

  close(): void {
    this.#gl.deleteTexture(this.id);
    this.#gl.deleteFramebuffer(this.#frame);
    this.#gl.bindFramebuffer(this.#gl.FRAMEBUFFER, null);
    this.id = null;
    this.#frame = null;
    this.w = this.h = 0;
  }
}
