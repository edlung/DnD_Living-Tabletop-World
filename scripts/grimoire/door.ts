import { mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp, { type Sharp } from 'sharp';

/**
 * Cuts the painted parts of the bookcase, its drawer and the leaf of the chronicle
 * (docs/GRIMOIRE_PLAN.md, work order GRIMOIRE_4):
 *
 *   node scripts/grimoire/door.ts <originals of the case> <originals of the leaves>
 *
 * The case is put together of parts that repeat without a seam, so it is sharp in a window of any
 * width: a part is laid beside its own mirror image, or cut from one arch to another. Written to
 * `apps/table/public/grimoire/art/` and, for each book's own leaf, `…/grimoire/books/<id>/folio.webp`.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
const ART = join(root, 'apps/table/public/grimoire/art');
const BOOKS = join(root, 'apps/table/public/grimoire/books');
const [caseDir = '', leafDir = ''] = process.argv.slice(2);

const tell = (words: string): void => {
  process.stdout.write(`${words}\n`);
};
const NONE = { r: 0, g: 0, b: 0, alpha: 0 } as const;
const from = (name: string) => sharp(join(caseDir, `${name}.png`)).ensureAlpha();
const write = async (image: Buffer | Sharp, name: string, quality = 82) => {
  const out = Buffer.isBuffer(image) ? sharp(image) : image;
  const info = await out.webp({ quality, alphaQuality: 90 }).toFile(join(ART, `${name}.webp`));
  tell(
    `${name} ${String(info.width)} × ${String(info.height)}, ${String(Math.round(info.size / 1024))} KB`,
  );
};
const box = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 4, background: NONE } });

/** The picture and its mirror image beside it (or under it): both edges meet themselves. */
async function mirrored(image: Buffer, way: 'x' | 'y'): Promise<Buffer> {
  const { width, height } = await sharp(image).metadata();
  const back = await (way === 'x' ? sharp(image).flop() : sharp(image).flip()).png().toBuffer();
  return box(way === 'x' ? width * 2 : width, way === 'y' ? height * 2 : height)
    .composite([
      { input: image, left: 0, top: 0 },
      { input: back, left: way === 'x' ? width : 0, top: way === 'y' ? height : 0 },
    ])
    .png()
    .toBuffer();
}

/** The post: its mouldings and the vine between them, without the empty wood at both sides. */
async function post(): Promise<void> {
  const cut = (left: number, width: number) =>
    from('post').extract({ left, top: 0, width, height: 1536 }).png().toBuffer();
  const [l, m, r] = [await cut(0, 168), await cut(330, 340), await cut(856, 168)];
  // The vine's strip fades over the mouldings' inner wood, so no line shows where they meet.
  const fade = Buffer.from(
    `<svg width="340" height="1536"><defs><linearGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".12" stop-color="#fff"/><stop offset=".88" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="340" height="1536" fill="url(#g)"/></svg>`,
  );
  const vine = await sharp(m)
    .composite([{ input: fade, blend: 'dest-in' }])
    .png()
    .toBuffer();
  const whole = await box(596, 1536)
    .composite([
      { input: l, left: 0, top: 0 },
      {
        input: await sharp(l)
          .extract({ left: 128, top: 0, width: 40, height: 1536 })
          .resize(260, 1536, { fit: 'fill' })
          .png()
          .toBuffer(),
        left: 168,
        top: 0,
      },
      { input: r, left: 428, top: 0 },
      { input: vine, left: 128, top: 0 },
    ])
    .png()
    .toBuffer();
  await write(sharp(await mirrored(whole, 'y')).resize(260), 'case-post', 80);
}

/**
 * Evens out the light along a strip that is repeated: a painter lights it warm at one end and cold
 * at the other, and every joint would show. Fine grain and carving stay.
 */
async function evened(image: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(image)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const REACH = 90;
  // Band by band: the light on the carving and on the panel under it changes differently.
  const BANDS = 9;
  const TALL = H / BANDS;
  for (let c = 0; c < 3; c += 1) {
    const share = Array.from({ length: BANDS }, (_, band) => {
      const [top, foot] = [Math.floor(band * TALL), Math.floor((band + 1) * TALL)];
      const mean = Array.from({ length: W }, (_, x) => {
        let sum = 0;
        for (let y = top; y < foot; y += 1) sum += data[(y * W + x) * 4 + c] ?? 0;
        return sum / (foot - top);
      });
      const all = mean.reduce((x, y) => x + y, 0) / W;
      return mean.map((_, x) => {
        const near = mean.slice(Math.max(0, x - REACH), Math.min(W, x + REACH));
        return all / (near.reduce((p, q) => p + q, 0) / near.length);
      });
    });
    for (let y = 0; y < H; y += 1) {
      const at = Math.max(0, Math.min(BANDS - 1, y / TALL - 0.5));
      const [low, high] = [share[Math.floor(at)] ?? [], share[Math.ceil(at)] ?? []];
      const k = at - Math.floor(at);
      for (let x = 0; x < W; x += 1) {
        const i = (y * W + x) * 4 + c;
        const by = (low[x] ?? 1) * (1 - k) + (high[x] ?? 1) * k;
        data[i] = Math.min(255, Math.round((data[i] ?? 0) * by));
      }
    }
  }
  return sharp(data, { raw: { width: W, height: H, channels: 4 } })
    .png()
    .toBuffer();
}

async function wall(): Promise<void> {
  const half = await from('wall').resize(1000).linear(1.55, 6).png().toBuffer();
  await write(await mirrored(half, 'x'), 'case-wall', 62);
}

/** One shelf: the shadow of the board above it, the space for the books, the board. */
async function board(): Promise<void> {
  const TALL = 900;
  const plank = await from('board')
    .extract({ left: 0, top: 423, width: 1536, height: 190 })
    .resize({ width: 790 })
    .png()
    .toBuffer();
  const { width, height } = await sharp(plank).metadata();
  const shade = Buffer.from(
    `<svg width="${String(width)}" height="${String(TALL)}"><defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-opacity=".78"/><stop offset=".12" stop-opacity=".34"/><stop offset=".34" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
  );
  const shelf = await box(width, TALL)
    .composite([
      { input: shade, left: 0, top: 0 },
      { input: plank, left: 0, top: TALL - height },
    ])
    .png()
    .toBuffer();
  await write(await mirrored(shelf, 'x'), 'case-shelf', 80);
}

/** The cornice in three: its two ends, and the arches between them from pillar to pillar. */
async function top(): Promise<void> {
  const [Y, H, L, R] = [364, 328, 283, 1255];
  const cut = (left: number, width: number) =>
    from('top').extract({ left, top: Y, width, height: H }).png().toBuffer();
  const half = (image: Buffer) => sharp(image).resize({ height: 260 });
  await write(half(await cut(0, L)), 'case-top-l');
  await write(half(await cut(R, 1536 - R)), 'case-top-r');
  const FADE = 40;
  const mid = await evened(await cut(L, R - L));
  const before = await cut(L - FADE, FADE);
  const fade = Buffer.from(
    `<svg width="${String(FADE)}" height="${String(H)}"><defs><linearGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
  );
  const end = await sharp(before)
    .composite([{ input: fade, blend: 'dest-in' }])
    .png()
    .toBuffer();
  const tile = await sharp(mid)
    .composite([{ input: end, left: R - L - FADE, top: 0 }])
    .png()
    .toBuffer();
  await write(half(tile), 'case-top-m');
}

async function drawer(): Promise<void> {
  const front = await trimmed(join(caseDir, 'drawer2.png'));
  await write(front.resize({ width: 1500 }), 'case-drawer');
  await write(from('inside').flatten({ background: '#120807' }), 'drawer-in', 78);
}

/** The picture without its empty surroundings. */
async function trimmed(path: string): Promise<Sharp> {
  const { data, info } = await sharp(path)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const solid = (x: number, y: number) => (data[(y * W + x) * 4 + 3] ?? 0) > 100;
  const row = (y: number) =>
    Array.from({ length: W }, (_, x) => solid(x, y)).filter(Boolean).length;
  const col = (x: number) =>
    Array.from({ length: H }, (_, y) => solid(x, y)).filter(Boolean).length;
  let [t, b, l, r] = [0, H - 1, 0, W - 1];
  while (t < H && row(t) < W * 0.05) t += 1;
  while (b > t && row(b) < W * 0.05) b -= 1;
  while (l < W && col(l) < H * 0.05) l += 1;
  while (r > l && col(r) < H * 0.05) r -= 1;
  return sharp(path).extract({ left: l, top: t, width: r - l + 1, height: b - t + 1 });
}

async function leaves(): Promise<void> {
  const leaf = async (path: string, out: string) => {
    const { size } = await (
      await trimmed(path)
    )
      .resize(1440, 940, { fit: 'fill' })
      .webp({ quality: 74, alphaQuality: 80 })
      .toFile(out);
    return size;
  };
  await leaf(join(caseDir, 'folio.png'), join(ART, 'folio.webp'));
  if (!leafDir) return;
  let all = 0;
  const names = (await readdir(leafDir)).filter((x) => /^(?!ref-).*\.png$/.test(x));
  for (const name of names) {
    const id = name.replace('.png', '');
    await mkdir(join(BOOKS, id), { recursive: true });
    all += await leaf(join(leafDir, name), join(BOOKS, id, 'folio.webp'));
  }
  tell(`${String(names.length)} leaves, ${String(Math.round(all / 1024))} KB`);
}

await post();
await wall();
await board();
await top();
await drawer();
await leaves();
