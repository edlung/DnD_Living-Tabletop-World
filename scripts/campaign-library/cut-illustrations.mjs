/** Mechanical extraction of the original painted sheets. No network or game state. */
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { figureSprites } from './figure-sprites.mjs';

const hash = (image) => createHash('sha256').update(image).digest('hex');

// Find the unpainted gutters instead of assuming equal-sized panels. The
// original art can have irregular framing. Reject a missing or doubled row.
function divisions(histogram, count) {
  const span = histogram.length / count;
  const edges = [0];
  const weak = [];
  for (let i = 1; i < count; i++) {
    const middle = Math.round(i * span);
    let best = middle;
    for (let j = middle - Math.round(span * 0.26); j < middle + span * 0.26; j++) {
      const score = (k) => histogram[k] - (Math.abs(middle - k) / span) * 0.27;
      if (score(j) > score(best)) best = j;
    }
    if (histogram[best] < 0.53) {
      weak.push(i);
      best = middle;
    }
    edges.push(best);
  }
  edges.push(histogram.length);
  return { edges, weak };
}

async function panelCuts(png, sheet, id) {
  const { data, info } = await sharp(png)
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const xs = new Float64Array(width);
  const ys = new Float64Array(height);
  for (let y = 0; y < height; y++) {
    for (let x = 0, k = 3 * width * y; x < width; x++, k += 3) {
      if (Math.min(data[k], data[k + 1], data[k + 2]) > 200) {
        xs[x] += 1 / height;
        ys[y] += 1 / width;
      }
    }
  }
  const cols = divisions(xs, sheet.cols);
  const rows = divisions(ys, sheet.rows);
  if (cols.weak.length || rows.weak.length)
    process.stderr.write(
      'Inspect gutters for ' + id + ' ' + JSON.stringify([cols.weak, rows.weak]) + '\n',
    );
  const lefts = sheet.lefts ?? cols.edges;
  const tops = sheet.tops ?? rows.edges;
  if (lefts.length !== sheet.cols + 1 || tops.length !== sheet.rows + 1) throw Error(id);
  return sheet.cells.map((cell, index) => {
    const i = index % sheet.cols;
    const j = Math.floor(index / sheet.cols);
    const rect = sheet.rects?.[index] ?? {
      left: lefts[i] + 7,
      top: tops[j] + 7,
      width: lefts[i + 1] - lefts[i] - 14,
      height: tops[j + 1] - tops[j] - 14,
    };
    if (rect.width < 120 || rect.height < 100) throw Error('Panel too small: ' + id);
    return { rect, image: sharp(png).extract(rect) };
  });
}

async function cut(root, id) {
  const dir = join(root, 'cuts', id);
  const file = join(root, 'images', id);
  const sheet = JSON.parse(await readFile(file + '.json', 'utf8'));
  const png = await readFile(file + '.png');
  const originalSha256 = hash(png);
  const inputs = hash(JSON.stringify(sheet));
  const index = join(dir, 'index.json');
  const existing = await readFile(index, 'utf8').catch((e) => {
    if (e.code !== 'ENOENT') throw e;
  });
  if (existing) {
    const last = JSON.parse(existing);
    if (last.originalSha256 === originalSha256 && last.inputs === inputs) return;
  }
  await mkdir(dir, { recursive: true });
  const pieces = sheet.cells
    ? await panelCuts(png, sheet, id)
    : await figureSprites(png, sheet.cols, sheet.rows, sheet.names.length);
  const cells = [];
  for (const [i, piece] of pieces.entries()) {
    if (!piece) {
      process.stderr.write('Absent cell in ' + id + ' at ' + String(i) + '\n');
      cells.push(null);
      continue;
    }
    const { rect, image } = piece;
    if (!sheet.cells) {
      const size = Math.min(768, Math.ceil(Math.max(rect.width, rect.height) * 1.06));
      image.resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
    }
    const bytes = await image.webp({ quality: 91, alphaQuality: 100, effort: 4 }).toBuffer();
    const name = String(i + 1) + '.webp';
    await writeFile(join(dir, name), bytes);
    cells.push({ file: name, rect, sha256: hash(bytes) });
  }
  await writeFile(index, JSON.stringify({ originalSha256, inputs, cells }, null, 2) + '\n');
}

const root = process.argv[2];
if (!root) throw Error('Pass an art workspace');
const ids = process.argv.slice(3);
for (const file of (await readdir(join(root, 'images'))).sort()) {
  if (!file.endsWith('.json') || (ids.length && !ids.includes(file.slice(0, -5)))) continue;
  await cut(root, file.slice(0, -5));
}
