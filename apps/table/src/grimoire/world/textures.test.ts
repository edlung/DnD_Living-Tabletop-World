import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DECODES_MS, Textures } from './textures.ts';

/**
 * A browser like Safari's engine at its slowest: a picture loads first and is decoded when the test
 * says so, and until then the card gets no points of it.
 */
class Picture {
  static readonly all: Picture[] = [];
  onload = () => undefined;
  onerror = () => undefined;
  src = '';
  naturalWidth = 1536;
  naturalHeight = 1024;
  points = false;
  asked: { ok: () => void; no: (why: Error) => void }[] = [];
  constructor() {
    Picture.all.push(this);
  }
  decode(): Promise<void> {
    return new Promise((ok, no) => this.asked.push({ ok, no }));
  }
  decoded(): void {
    this.points = true;
    for (const { ok } of this.asked.splice(0)) ok();
  }
}

function card() {
  const given: boolean[] = [];
  const gl = {
    createTexture: () => ({}),
    getExtension: () => null,
    texImage2D: (...all: unknown[]) => given.push((all.at(-1) as Picture).points),
    ...Object.fromEntries(
      ['bindTexture', 'pixelStorei', 'generateMipmap', 'texParameteri'].map((name) => [
        name,
        () => undefined,
      ]),
    ),
  };
  const changed = vi.fn();
  return {
    given,
    changed,
    textures: new Textures(gl as unknown as WebGL2RenderingContext, changed),
  };
}
const settled = () => vi.advanceTimersByTimeAsync(0);
const last = () => Picture.all.at(-1) as Picture;

beforeEach(() => {
  vi.useFakeTimers();
  Picture.all.length = 0;
  vi.stubGlobal('Image', Picture);
  vi.stubGlobal('window', globalThis);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('a picture on its way to the card', () => {
  it('waits, loaded, until it is decoded', async () => {
    const { given, changed, textures } = card();
    const cover = textures.get('waits.webp');
    last().onload();
    await settled();
    expect(given).toEqual([]);
    expect(cover.ready).toBe(false);

    last().decoded();
    await settled();
    expect(given).toEqual([true]);
    expect(cover).toMatchObject({ ready: true, size: [1536, 1024] });
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it('waits again for a second world: the page may be decoding it anew', async () => {
    card().textures.get('twice.webp');
    last().onload();
    await settled();
    last().decoded();
    await settled();

    last().points = false;
    const { given, textures } = card();
    textures.get('twice.webp');
    await settled();
    expect(Picture.all).toHaveLength(1);
    expect(given).toEqual([]);
    last().decoded();
    await settled();
    expect(given).toEqual([true]);
  });

  it('is tried as it is when it cannot be decoded ahead, or nobody says', async () => {
    const { given, textures } = card();
    const refused = textures.get('refused.webp');
    last().onload();
    await settled();
    last().asked[0]?.no(new Error('EncodingError'));
    await settled();
    expect(given).toHaveLength(1);
    expect(refused.ready).toBe(true);

    const silent = textures.get('silent.webp');
    last().onload();
    await vi.advanceTimersByTimeAsync(DECODES_MS - 1);
    expect(silent.ready).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(silent.ready).toBe(true);
    expect(given).toHaveLength(2);
  });

  it('is not given when it did not load, and another world asks for it anew', async () => {
    const { given, textures } = card();
    const lost = textures.get('lost.webp');
    last().onerror();
    await vi.advanceTimersByTimeAsync(DECODES_MS);
    expect(given).toEqual([]);
    expect(lost.ready).toBe(false);
    card().textures.get('lost.webp');
    expect(Picture.all).toHaveLength(2);
  });
});
