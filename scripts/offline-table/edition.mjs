import { readFile, readdir } from 'node:fs/promises';
import filesList from './files.json' with { type: 'json' };
import { createHash } from 'node:crypto';
import { manualCheckDifficulties } from '../../packages/contracts/src/campaign/manual-check.ts';
import { addIllustrations } from './illustrations.mjs';

const root = new URL('../../', import.meta.url);
const pilot = new URL('docs/design/lighthouse-shelf/', root);
const source = new URL('apps/web/offline/', root);
const read = (directory, name) => readFile(new URL(name, directory));

// This directory is also the complete portable edition, including its licences.
// The allowlist is shared by the preview and the build.
export async function edition() {
  const files = new Map();
  files.set('index.html', await read(root, 'apps/web/index.html'));
  files.set('NOTICE.txt', await read(root, 'NOTICE.md'));
  async function copy(directory, names, prefix = '') {
    await Promise.all(
      names.map(async (name) => files.set(prefix + name, await read(directory, name))),
    );
  }
  await copy(
    source,
    (await readdir(source)).filter((name) => /\.(html|js|css)$/.test(name)),
  );
  const lan = new URL('lan/', import.meta.url);
  await copy(lan, [
    'lighthouse.mjs',
    'lan-room.mjs',
    'lan-trade.mjs',
    'Start.command',
    'Start.cmd',
  ]);
  files.set('lan-files.json', Buffer.from(JSON.stringify(filesList)));
  files.set(
    'lan-qr.js',
    Buffer.concat([
      Buffer.from('/*\n'),
      await read(lan, 'qr-license.txt'),
      Buffer.from('*/\n'),
      await read(root, 'apps/web/node_modules/qrcode-generator/qrcode.js'),
    ]),
  );
  await copy(pilot, [
    'icons.js',
    'dice-assets.js',
    'scene-cues.js',
    'data/cast.generated.js',
    'data/player-heroes.generated.js',
    'data/materials.generated.js',
    'runtime/dice3d.min.js',
    'runtime/THIRD_PARTY_LICENSES.txt',
  ]);
  const artwork = (await readdir(new URL('art/', pilot))).filter(
    (name) =>
      /^(place-|map-|portrait-|item-d(?:6|20)\.|archipelago\.|moment\.|desk\.|vellum\.)/.test(
        name,
      ) && name.endsWith('.webp'),
  );
  await copy(new URL('art/', pilot), artwork, 'art/');
  await copy(
    new URL('fonts/', pilot),
    (await readdir(new URL('fonts/', pilot))).filter((name) => /\.(woff2|txt)$/.test(name)),
    'fonts/',
  );
  await copy(
    new URL('apps/web/src/dice/samples/', root),
    ['1d4.wav', '1d6.wav', '1d8.wav', '1d20.wav', '2d6.wav', 'CREDITS.md'],
    'sounds/',
  );
  const book = JSON.parse(await read(root, 'fixtures/campaign-library/lighthouse/book.json'));
  for (const chapter of book.chapters) {
    chapter.guide = chapter.guide.filter((entry) => !entry.title.startsWith('Мика Переплёт'));
    if ([6, 9].includes(chapter.number)) {
      const level = chapter.number === 6 ? 4 : 5;
      chapter.rest = `После отдыха мастер может предложить уровень ${level}. Откройте «Стол мастера» → «Опыт и уровни». Повышение подтверждается отдельно.`;
    }
    for (const page of chapter.pages) {
      page.manualDcs = manualCheckDifficulties(page.check);
      if (page.key === 'homecoming-scene-2')
        page.text = page.text.replace('; Мика — оставить чистые страницы', '');
    }
  }
  const artRoot = new URL('campaigns/lighthouse/assets/', root);
  const opponents = await addIllustrations(artRoot, files, book);
  const manifest = JSON.parse(await read(artRoot, 'manifest.json'));
  // The first and last scene use the campaign plate. Keep the earlier painting
  // for the middle scene, without changing the public location identifier.
  for (const place of new Set(book.chapters.map((chapter) => chapter.place))) {
    const plate = manifest.assets.find((asset) => asset.id === place);
    const image = await read(artRoot, 'runtime/' + place + '.webp');
    const original = files.get('art/place-' + place + '.webp');
    if (
      !original ||
      !plate ||
      createHash('sha256').update(image).digest('hex') !== plate.runtimeSha256 ||
      book.chapters.some((c) => c.place === place && c.number < plate.revealFromEvening)
    )
      throw new Error('Plate provenance or timing mismatch: ' + place);
    files.set('art/alternate-' + place + '.webp', original);
    files.set('art/place-' + place + '.webp', image);
  }
  const plateIds = ['notebook', 'seed', 'mirror', 'bridge', 'tuning', 'dawn'];
  const plates = manifest.assets
    .filter((p) => plateIds.includes(p.id))
    .map((p) => ({
      art: p.id,
      title: p.title,
      chapter: p.revealFromEvening,
    }));
  await Promise.all(
    plates.map(async (p) =>
      files.set('art/event-' + p.art + '.webp', await read(artRoot, 'runtime/' + p.art + '.webp')),
    ),
  );
  files.set(
    'data/dm-book.js',
    Buffer.from(
      `window.DMBook = ${JSON.stringify(book)};\nwindow.Lighthouse = ${JSON.stringify({ plates, opponents })};\n`,
    ),
  );
  return files;
}
