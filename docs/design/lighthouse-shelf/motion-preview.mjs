// Render the actual, deterministic stage without a browser. Optional @napi-rs/canvas for proofing.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createContext, runInContext } from 'node:vm';
import sharp from 'sharp';
const { createCanvas, Path2D, GlobalFonts, loadImage } = createRequire(import.meta.url)(
  '@napi-rs/canvas',
);
const base = new URL('motion-first/dist/', import.meta.url);
const file = (key) => fileURLToPath(new URL(key, base));
for (const subset of ['cyrillic']) {
  GlobalFonts.registerFromPath(
    file('fonts/cormorant-garamond-' + subset + '-700-normal.woff2'),
    'Folio',
  );
  GlobalFonts.registerFromPath(file('fonts/alegreya-' + subset + '-400-normal.woff2'), 'Reader');
}
const scope = createContext({ window: { Lantern: {} }, Path2D });
for (const name of [
  'data/dm-book',
  'data/cast.generated',
  'data/materials.generated',
  'scene-cues',
  'paint',
  'air',
  'storyboard',
  'navigation',
  'stage',
  'atlas',
]) {
  runInContext(readFileSync(file(name + '.js'), 'utf8'), scope, { filename: name + '.js' });
}
export const L = scope.window.Lantern;
export const assets = {};
const keys = new Set(L.pages.flatMap((page) => Array.from(L.imagesFor(page, 'scene'))));
keys.add('archipelago');
// The software renderer lacks the browser's mipmaps for art on the filmstrip.
for (const key of keys) {
  const path = file('art/' + key + '.webp');
  const image = await loadImage(path);
  const sizes = key.startsWith('portrait-') || key === 'item-d20' ? [86] : [172, 400, 700];
  for (const size of sizes) {
    if (image.width > size * 1.32)
      assets[size + '-' + key] = await loadImage(await sharp(path).resize(size).png().toBuffer());
  }
  assets[key] = image;
}
export function render(width, height, options = {}, scale = 1) {
  const canvas = createCanvas(Math.round(width * scale), Math.round(height * scale)),
    ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = 'high';
  const p = L.painter(ctx, assets);
  const s = {
    page: L.pages[0],
    time: 2,
    progress: 1,
    dir: 1,
    screen: 'scene',
    mark: null,
    hot: null,
    mouse: { x: 0, y: 0 },
    ...options,
  };
  const hits = L.draw(p, s, width, height);
  return { canvas, hits, ctx };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [where, w, h, n, screen] = process.argv.slice(2);
  const { canvas } = render(+w || 1440, +h || 900, {
    page: L.pages[+n || 0],
    screen: screen || 'scene',
  });
  writeFileSync(where, canvas.toBuffer('image/png'));
}
