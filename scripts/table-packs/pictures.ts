import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

import type { PackSource } from '../../apps/table/src/packs/format.ts';

/**
 * A book's pictures as the table needs them: re-encoded WebP no longer than a kind's size (a
 * thumbnail beside the larger ones for the book's pages), materials and table controls copied as
 * they are. Each output is kept in a cache keyed by the source's size, time and the settings, so
 * a second build of the 55 books re-encodes only what changed.
 */
export type Kind = 'scene' | 'portrait' | 'item' | 'token' | 'map' | 'material';

const SIZES: Readonly<Record<Kind, readonly [number, number, number | null] | null>> = {
  scene: [1600, 82, 640],
  portrait: [1200, 82, 520],
  item: [640, 82, 256],
  token: [320, 84, null],
  map: [1800, 84, 720],
  material: null,
};

export interface Picture {
  readonly src: string;
  readonly thumb?: string;
}

const CACHE = fileURLToPath(new URL('../../node_modules/.cache/table-packs', import.meta.url));

async function encoded(source: string, longest: number, quality: number): Promise<Uint8Array> {
  const info = await stat(source);
  const key = createHash('sha256')
    .update(
      `${source}|${String(info.size)}|${String(info.mtimeMs)}|${String(longest)}|${String(quality)}`,
    )
    .digest('hex')
    .slice(0, 32);
  const cached = join(CACHE, `${key}.webp`);
  try {
    return new Uint8Array(await readFile(cached));
  } catch {
    const out = await sharp(source)
      .resize({ width: longest, height: longest, fit: 'inside', withoutEnlargement: true })
      .webp({ quality, effort: 5 })
      .toBuffer();
    await mkdir(CACHE, { recursive: true });
    await writeFile(cached, out);
    return new Uint8Array(out);
  }
}

async function exists(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

/** Collects one book's pictures once each and answers the paths its JSON names them by. */
export class Pictures {
  readonly files = new Map<string, PackSource>();
  readonly #encode: boolean;

  /** `encode: false` checks that every source exists and records its path, writing no bytes. */
  constructor(options: { readonly encode: boolean } = { encode: true }) {
    this.#encode = options.encode;
  }
  readonly #done = new Map<string, Picture>();

  /** Adds `source` as `img/<key>.webp` (and `img/<key>.t.webp`), or null if it is missing. */
  async add(key: string, source: string, kind: Kind): Promise<Picture | null> {
    const known = this.#done.get(key);
    if (known) return known;
    // A missing source is not remembered: the caller may try the next one under the same key.
    if (!(await exists(source))) return null;
    const path = `img/${key}.webp`;
    const size = SIZES[kind];
    let picture: Picture;
    if (!this.#encode) {
      this.#put(path, new Uint8Array(0));
      picture = size?.[2] ? { src: path, thumb: `img/${key}.t.webp` } : { src: path };
      if (picture.thumb) this.#put(picture.thumb, new Uint8Array(0));
      this.#done.set(key, picture);
      return picture;
    }
    if (!size) {
      this.#put(path, new Uint8Array(await readFile(source)));
      picture = { src: path };
    } else {
      const [longest, quality, thumb] = size;
      this.#put(path, await encoded(source, longest, quality));
      if (thumb) {
        const small = `img/${key}.t.webp`;
        this.#put(small, await encoded(source, thumb, 76));
        picture = { src: path, thumb: small };
      } else {
        picture = { src: path };
      }
    }
    this.#done.set(key, picture);
    return picture;
  }

  /** A table control painted for the book (`ui/<name>.webp`), copied as it is. */
  async ui(name: string, source: string): Promise<string | null> {
    if (!(await exists(source))) return null;
    const path = `ui/${name}.webp`;
    this.#put(path, this.#encode ? new Uint8Array(await readFile(source)) : new Uint8Array(0));
    return path;
  }

  #put(path: string, bytes: Uint8Array): void {
    this.files.set(path, {
      path,
      type: path.endsWith('.webp') ? 'image/webp' : 'image/png',
      bytes,
    });
  }
}
