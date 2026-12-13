import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import sharp from 'sharp';

import { floodOut, glyphCells, glyphMask, load, seamless, toSharp, unscreen } from './pixels.ts';
import { CHANNEL, CONCEPTS, RECIPES, type Recipe } from './recipes.ts';

/**
 * Usage: node scripts/ui-kit/cli.ts <originals-dir> <prompts.json> <assets-dir> [name ...]
 * Turns GPT originals (<name>.png, kept outside the repository) into the shipped UI kit under
 * <assets-dir>/ui-kit/ and records provenance in <assets-dir>/ui-kit.manifest.json.
 */
interface PromptRecord {
  readonly refs: readonly string[];
  readonly prompt: string;
  readonly channel?: string;
}

interface ManifestEntry {
  readonly source: string;
  readonly prompt: string;
  readonly references: readonly string[];
  readonly channel: string;
  readonly generated: string;
  readonly originalSha256: string;
  readonly recipe: string;
}

const [originals, promptsPath, assets, ...only] = process.argv.slice(2);
if (!originals || !promptsPath || !assets) {
  console.error('usage: cli.ts <originals-dir> <prompts.json> <assets-dir> [name ...]');
  process.exit(2);
}
const prompts = JSON.parse(await readFile(promptsPath, 'utf8')) as Record<string, PromptRecord>;
const manifestPath = join(assets, 'ui-kit.manifest.json');
const manifest: Record<string, ManifestEntry> = await readFile(manifestPath, 'utf8')
  .then((text) => (JSON.parse(text) as { assets: Record<string, ManifestEntry> }).assets)
  .catch(() => ({}));

const describe = (recipe: Recipe): string => {
  switch (recipe.kind) {
    case 'glyphs':
      if (recipe.transparentSource)
        return `single transparent glyph composited onto black, trimmed to ink and converted to a ${String(recipe.size)} px PNG alpha mask`;
      if (recipe.grid === 1)
        return `single glyph trimmed to ink; luminance to alpha mask; ${String(recipe.size)} px PNG`;
      return `4x4 sheet sliced by empty gaps; luminance to alpha mask; ${String(recipe.size)} px PNG`;
    case 'unscreen':
      return `black to alpha by brightness, colour un-premultiplied; trimmed; ${String(recipe.width)} px WebP`;
    case 'flood':
      return `edge-connected black to alpha, 1 px soft edge; trimmed; ${String(recipe.width)} px WebP`;
    case 'art':
      return `resized to ${String(recipe.width)} px wide; WebP q${String(recipe.quality)}`;
    case 'art-grid':
      return `${recipe.columns}×${recipe.rows} sheet cut by cell, trimmed to alpha, fitted into ${recipe.size} px PNG`;
    case 'tile':
      return `wrapped to tile seamlessly (offset blend); ${String(recipe.width)} px; WebP q${String(recipe.quality)}`;
  }
};

async function write(path: string, data: Buffer): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, data);
}

async function build(name: string, recipe: Recipe): Promise<string[]> {
  const source = join(originals ?? '', `${name}.png`);
  const image = await load(source);
  const root = join(assets ?? '', 'ui-kit');
  switch (recipe.kind) {
    case 'glyphs': {
      const grid = recipe.grid ?? 4;
      if (recipe.transparentSource) {
        const { data } = image;
        for (let pixel = 0; pixel < data.length; pixel += 4) {
          const alpha = (data[pixel + 3] ?? 0) / 255;
          for (let channel = pixel; channel < pixel + 3; channel++)
            data[channel] = (data[channel] ?? 0) * alpha;
        }
      }
      const cells = glyphCells(image, grid, grid);
      const files: string[] = [];
      for (const [index, file] of recipe.files.entries()) {
        const cell = cells[index];
        if (!cell) throw new Error(`${name}: glyph ${file ?? String(index)} not found`);
        if (file === null) continue;
        await write(join(root, file), await glyphMask(image, cell, recipe.size));
        files.push(file);
      }
      return files;
    }
    case 'unscreen':
    case 'flood': {
      const cut = recipe.kind === 'unscreen' ? unscreen(image) : floodOut(image, 30, recipe.seeds);
      const data = await toSharp(cut)
        .trim({ threshold: 1 })
        .resize({ width: recipe.width, withoutEnlargement: true })
        .webp({ quality: 88, alphaQuality: 100, effort: 6 })
        .toBuffer();
      await write(join(root, recipe.out), data);
      return [recipe.out];
    }
    case 'art':
    case 'tile': {
      const base = recipe.kind === 'tile' ? toSharp(seamless(image)) : toSharp(image);
      const data = await base
        .resize({ width: recipe.width, withoutEnlargement: true })
        .removeAlpha()
        .webp({ quality: recipe.quality, effort: 6 })
        .toBuffer();
      await write(join(root, recipe.out), data);
      return [recipe.out];
    }
    case 'art-grid': {
      const edge = (cell: number, length: number, cells: number) =>
        Math.round((cell * length) / cells);
      for (const [index, file] of recipe.files.entries()) {
        const column = index % recipe.columns;
        const row = Math.floor(index / recipe.columns);
        const left = edge(column, image.width, recipe.columns);
        const top = edge(row, image.height, recipe.rows);
        const width = edge(column + 1, image.width, recipe.columns) - left;
        const height = edge(row + 1, image.height, recipe.rows) - top;
        const cell = await toSharp(image).extract({ left, top, width, height }).png().toBuffer();
        const data = await sharp(cell)
          .trim({ threshold: 8 })
          .resize({ width: recipe.size, height: recipe.size, fit: 'inside' })
          .png({ compressionLevel: 9 })
          .toBuffer();
        await write(join(root, file), data);
      }
      return [...recipe.files];
    }
  }
}

const names = Object.keys(RECIPES).filter((name) => only.length === 0 || only.includes(name));
for (const name of names) {
  const recipe = RECIPES[name];
  const source = join(originals, `${name}.png`);
  const original = await readFile(source).catch(() => null);
  if (!recipe || !original) {
    console.warn(`skip  ${name}: no original`);
    continue;
  }
  const record = prompts[name];
  if (!record) throw new Error(`${name}: an original without its prompt`);
  const generated = (await stat(source)).mtime.toISOString().slice(0, 10);
  const files = await build(name, recipe);
  for (const file of files) {
    manifest[file] = {
      source: name,
      prompt: record.prompt,
      references: record.refs.map(
        (ref) => CONCEPTS[ref] ?? `ui-kit:${basename(ref).replace(/\.png$/, '')}`,
      ),
      channel: record.channel ?? CHANNEL,
      generated,
      originalSha256: createHash('sha256').update(original).digest('hex'),
      recipe: describe(recipe),
    };
  }
  console.log(`built ${name}: ${files.length} file(s)`);
}

const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
await write(
  manifestPath,
  Buffer.from(
    `${JSON.stringify(
      {
        about:
          'Provenance of every UI-kit picture (ADR 0034): each was made by an OpenAI image model; ' +
          'processing is mechanical (scripts/ui-kit). GPT originals are kept outside the repository.',
        assets: sorted,
      },
      null,
      2,
    )}\n`,
  ),
);
