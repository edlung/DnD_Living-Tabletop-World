import { existsSync, statSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { format } from 'prettier';
import sharp from 'sharp';

/**
 * Cuts the painted dress of each campaign for the grimoire (docs/GRIMOIRE_PLAN.md):
 *
 *   node scripts/grimoire/dress.ts <originals> <book sets> [id ...]
 *
 * From `<originals>/<id>-{trip,arch,cover,table,things,camp}.png` and `<book sets>/<id>/cover-corner.png`
 * to `apps/table/public/grimoire/books/<id>/`; the openings of the frames, measured, to
 * `apps/table/src/grimoire/looks/holes.json`. Without ids: every campaign whose pictures are there.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
const [from = '', sets = '', ...asked] = process.argv.slice(2);
const HOLES = `${root}apps/table/src/grimoire/looks/holes.json`;
interface Raw {
  readonly data: Buffer;
  readonly w: number;
  readonly h: number;
}
type Box = readonly [number, number, number, number];

async function raw(file: string): Promise<Raw> {
  const { data, info } = await sharp(file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
const picture = ({ data, w, h }: Raw) => sharp(data, { raw: { width: w, height: h, channels: 4 } });

/** Joined areas of a small mask: each one's box, its number of points, and whether it meets the edge. */
function areas(mask: Uint8Array, w: number, h: number) {
  const seen = new Int32Array(w * h).fill(-1);
  const found: { box: [number, number, number, number]; n: number; edge: boolean }[] = [];
  for (let start = 0; start < w * h; start += 1) {
    if (!mask[start] || (seen[start] ?? 0) >= 0) continue;
    const me = found.length;
    const queue = [start];
    seen[start] = me;
    const area = { box: [w, h, 0, 0] as [number, number, number, number], n: 0, edge: false };
    for (const at of queue) {
      const [x, y] = [at % w, Math.floor(at / w)];
      area.n += 1;
      if (!x || !y || x === w - 1 || y === h - 1) area.edge = true;
      area.box = [
        Math.min(area.box[0], x),
        Math.min(area.box[1], y),
        Math.max(area.box[2], x),
        Math.max(area.box[3], y),
      ];
      for (const next of [x ? at - 1 : -1, x < w - 1 ? at + 1 : -1, at - w, at + w])
        if (next >= 0 && next < w * h && mask[next] && (seen[next] ?? 0) < 0) {
          seen[next] = me;
          queue.push(next);
        }
    }
    found.push(area);
  }
  return { seen, found };
}
async function mask(it: Raw, k: number, blur: number, keep: (alpha: number) => boolean) {
  const [w, h] = [Math.floor(it.w / k), Math.floor(it.h / k)];
  const small = await picture(it)
    .extractChannel(3)
    .blur(blur)
    .resize(w, h, { fit: 'fill' })
    .raw()
    .toBuffer();
  return { w, h, mask: Uint8Array.from(small, (a) => (keep(a) ? 1 : 0)) };
}

/** The see-through places of a frame that do not run to its edge, from the left, as shares. */
async function openings(it: Raw): Promise<Box[]> {
  const m = await mask(it, 4, 0.5, (a) => a < 40);
  const share = (x: number, whole: number) => Number((x / whole).toFixed(4));
  return areas(m.mask, m.w, m.h)
    .found.filter((a) => !a.edge && a.n > (m.w * m.h) / 60)
    .map(({ box: [l, t, r, b] }): Box => [
      share(l, m.w),
      share(t, m.h),
      share(r + 1, m.w),
      share(b + 1, m.h),
    ])
    .sort((a, b) => a[0] - b[0]);
}

/** How wide the painted band is, as a share of its picture. */
async function bandOf(it: Raw): Promise<number> {
  const m = await mask(it, 4, 0.5, (a) => a > 60);
  const across = Array.from({ length: m.w }, (_, x) => x).filter((x) =>
    Array.from({ length: m.h }, (_, y) => m.mask[y * m.w + x]).some(Boolean),
  );
  return Number((((across.at(-1) ?? 0) - (across[0] ?? 0) + 1) / m.w).toFixed(3));
}

/** The six things of a sheet, each with only its own points, by the cell its middle lies in. */
async function things(it: Raw): Promise<(Raw | null)[]> {
  for (const [k, blur, least] of [
    [4, 3, 22],
    [2, 0.6, 90],
  ] as const) {
    const m = await mask(it, k, blur, (a) => a >= least);
    const { seen, found } = areas(m.mask, m.w, m.h);
    const cell = found.map(({ box: [l, t, r, b], n }) =>
      n < 14
        ? -1
        : Math.min(2, Math.floor(((l + r) / 2 / m.w) * 3)) + (((t + b) / 2 / m.h) * 2 >= 1 ? 3 : 0),
    );
    if (new Set(cell.filter((c) => c >= 0)).size < 6 && k === 4) continue;
    return Array.from({ length: 6 }, (_, i) => {
      const mine = found.filter((_area, n) => cell[n] === i);
      if (!mine.length) return null;
      const [l, t] = [
        Math.min(...mine.map((a) => a.box[0])) * k,
        Math.min(...mine.map((a) => a.box[1])) * k,
      ];
      const w = Math.min(it.w, (Math.max(...mine.map((a) => a.box[2])) + 1) * k) - l;
      const h = Math.min(it.h, (Math.max(...mine.map((a) => a.box[3])) + 1) * k) - t;
      const data = Buffer.alloc(w * h * 4);
      for (let y = 0; y < h; y += 1)
        for (let x = 0; x < w; x += 1) {
          const owner =
            seen[
              Math.min(m.h - 1, Math.floor((t + y) / k)) * m.w +
                Math.min(m.w - 1, Math.floor((l + x) / k))
            ] ?? -1;
          if (owner < 0 || cell[owner] !== i) continue;
          const at = ((t + y) * it.w + l + x) * 4;
          it.data.copy(data, (y * w + x) * 4, at, at + 4);
        }
      return { data, w, h };
    });
  }
  return [];
}

const ids = asked.length
  ? asked
  : (
      JSON.parse(await readFile(`${root}fixtures/campaign-library/index.json`, 'utf8')) as {
        campaigns: string[];
      }
    ).campaigns;
const holes: Record<
  string,
  { trip?: readonly Box[]; arch?: Box; camp?: true; pale?: true; ribbon?: number; band?: true }
> = existsSync(HOLES) ? (JSON.parse(await readFile(HOLES, 'utf8')) as typeof holes) : {};

async function dress(id: string): Promise<void> {
  const file = (piece: string) => `${from}/${id}-${piece}.png`;
  const out = `${root}apps/table/public/grimoire/books/${id}`;
  /** Drawn, and not cut since: a second run cuts only what is new. */
  const has = (piece: string) => {
    const made = `${out}/${piece === 'things' ? 't-5' : piece}.webp`;
    return (
      existsSync(file(piece)) &&
      !(existsSync(made) && statSync(made).mtimeMs > statSync(file(piece)).mtimeMs)
    );
  };
  const mine = { ...holes[id] };
  // The fittings and the ribbon come from the book's own set; a book without one has them here.
  const made = (of: string, own: string) => {
    const drawn = `${sets}/${id}/${of}.png`;
    return existsSync(drawn) ? drawn : file(own);
  };
  const band = made('ribbon', 'ribbon');
  if (mine.ribbon === undefined && existsSync(band)) mine.ribbon = await bandOf(await raw(band));
  if (band === file('ribbon') && has('ribbon')) {
    mine.band = true;
    await mkdir(out, { recursive: true });
    await sharp(band).resize({ height: 1000 }).webp({ quality: 80 }).toFile(`${out}/ribbon.webp`);
  }
  if (Object.keys(mine).length) holes[id] = mine;
  if (!['trip', 'arch', 'cover', 'table', 'things', 'camp', 'corner'].some(has)) return;
  await mkdir(out, { recursive: true });
  const alpha = { quality: 82, alphaQuality: 90, effort: 5 } as const;
  if (has('trip')) {
    const it = await raw(file('trip'));
    const found = await openings(it);
    if (found.length === 3) mine.trip = found;
    else process.stdout.write(`${id}: ${String(found.length)} openings in the altarpiece\n`);
    await picture(it).webp(alpha).toFile(`${out}/trip.webp`);
  }
  if (has('arch')) {
    const it = await raw(file('arch'));
    const [found] = await openings(it);
    if (found) mine.arch = found;
    else process.stdout.write(`${id}: no opening in the arch\n`);
    await picture(it).resize({ height: 760 }).webp(alpha).toFile(`${out}/arch.webp`);
  }
  if (has('cover')) {
    await sharp(file('cover'))
      .resize({ width: 640 })
      .webp({ quality: 78, effort: 5 })
      .toFile(`${out}/cover.webp`);
    // The empty panel the name is tooled into: on pale cloth gold is not seen, ink is.
    const { width, height } = await sharp(file('cover')).metadata();
    const cloth = await sharp(file('cover'))
      .extract({
        left: Math.round(width * 0.2),
        top: Math.round(height * 0.13),
        width: Math.round(width * 0.6),
        height: Math.round(height * 0.12),
      })
      .greyscale()
      .png()
      .toBuffer();
    const panel = await sharp(cloth).stats();
    if ((panel.channels[0]?.mean ?? 0) > 105) mine.pale = true;
    else delete mine.pale;
  }
  if (has('table')) {
    // The rim some of them have would show as a stripe across the wood.
    const { width, height } = await sharp(file('table')).metadata();
    const cut = Math.round(width * 0.045);
    await sharp(file('table'))
      .extract({ left: cut, top: cut, width: width - cut * 2, height: height - cut * 2 })
      .resize({ width: 1280 })
      .webp({ quality: 74, effort: 5 })
      .toFile(`${out}/table.webp`);
  }
  if (has('camp')) {
    mine.camp = true;
    await sharp(file('camp'))
      .resize({ width: 1440 })
      .webp({ quality: 72, effort: 5 })
      .toFile(`${out}/camp.webp`);
  }
  if (has('things')) {
    const got = await things(await raw(file('things')));
    await Promise.all(
      Array.from({ length: 6 }, async (_, i) => {
        const it = got[i];
        if (!it) {
          process.stdout.write(`${id}: thing ${String(i)} was not found\n`);
          return;
        }
        await picture(it)
          .trim({ threshold: 40 })
          .resize({ width: 520, height: 520, fit: 'inside', withoutEnlargement: true })
          .webp(alpha)
          .toFile(`${out}/t-${String(i)}.webp`);
      }),
    );
  }
  const corner = made('cover-corner', 'corner');
  if (existsSync(corner))
    await sharp(corner)
      .trim({ threshold: 20 })
      .resize({ width: 260, height: 260, fit: 'inside' })
      .webp(alpha)
      .toFile(`${out}/corner.webp`);
  if (Object.keys(mine).length) holes[id] = mine;
}
for (let i = 0; i < ids.length; i += 4) await Promise.all(ids.slice(i, i + 4).map(dress));
await writeFile(
  HOLES,
  await format(
    JSON.stringify(
      Object.fromEntries(Object.entries(holes).sort(([a], [b]) => a.localeCompare(b))),
    ),
    { parser: 'json', printWidth: 100 },
  ),
);
process.stdout.write(`${String(Object.keys(holes).length)} campaigns dressed\n`);
