import { PLAIN_FACTS, readFacts, type Facts } from './facts.ts';

/** The table's pictures on the graphics card, each loaded once for a world. */
export interface Texture {
  ready: boolean;
  id: WebGLTexture | null;
  size: readonly [number, number];
  facts: Facts;
}

/** What was read of a picture is the same in every world that shows it. */
const read = new Map<string, Facts>();

const images = new Map<string, Promise<HTMLImageElement>>();
function picture(url: string): Promise<HTMLImageElement> {
  const had = images.get(url);
  if (had) return had;
  const made = new Promise<HTMLImageElement>((ok, no) => {
    const image = new Image();
    image.onload = () => {
      ok(image);
    };
    image.onerror = () => {
      images.delete(url);
      no(new Error(`no picture ${url}`));
    };
    image.src = url;
  });
  images.set(url, made);
  return made;
}

export class Textures {
  readonly #gl: WebGL2RenderingContext;
  readonly #all = new Map<string, Texture>();
  readonly #changed: () => void;

  constructor(gl: WebGL2RenderingContext, changed: () => void) {
    this.#gl = gl;
    this.#changed = changed;
  }

  get(url: string, tiled = false): Texture {
    const had = this.#all.get(url);
    if (had) return had;
    const made: Texture = { ready: false, id: null, size: [1, 1], facts: PLAIN_FACTS };
    this.#all.set(url, made);
    picture(url).then(
      (image) => {
        const g = this.#gl;
        made.id = g.createTexture();
        g.bindTexture(g.TEXTURE_2D, made.id);
        g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, image);
        g.generateMipmap(g.TEXTURE_2D);
        const wrap = tiled ? g.MIRRORED_REPEAT : g.CLAMP_TO_EDGE;
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wrap);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, wrap);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
        const sharp = g.getExtension('EXT_texture_filter_anisotropic');
        if (sharp) g.texParameterf(g.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        made.size = [image.naturalWidth, image.naturalHeight];
        made.facts = read.get(url) ?? readFacts(image);
        read.set(url, made.facts);
        made.ready = true;
        this.#changed();
      },
      () => undefined,
    );
    return made;
  }
}
