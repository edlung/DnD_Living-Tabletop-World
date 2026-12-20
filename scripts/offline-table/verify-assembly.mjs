import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { edition } from './edition.mjs';
import files from './files.json' with { type: 'json' };

const root = new URL('../../', import.meta.url);
const read = (name) => readFile(new URL(name, root), 'utf8');
const player = new Set(files.player);
const paths = [...files.player, ...files.master].sort();
const built = await edition();
assert.deepEqual([...built.keys()].sort(), paths);
assert.deepEqual(
  files.player.filter((p) => p.startsWith('data/')),
  ['data/player-heroes.generated.js'],
);
for (const name of paths) {
  const bytes = built.get(name);
  assert.ok(
    bytes.equals(await readFile(new URL('apps/web/build/' + name, root))),
    'Stale build: ' + name,
  );
  if (name.endsWith('.html')) {
    for (const [, link] of String(bytes).matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (link.startsWith('data:')) continue;
      assert.ok((player.has(name) ? player : built).has(link), name + ' → ' + link);
    }
  }
}
const book = JSON.parse(await read('fixtures/campaign-library/lighthouse/book.json'));
// The library supports the substitute hero. This edition only has the three fixed sheets.
const master = String(built.get('data/dm-book.js'));
const privateImages = paths.filter((path) => path.startsWith('art/book-'));
assert.equal(
  privateImages.length,
  book.chapters.reduce((n, c) => n + 1 + c.pages.length, 0),
);
for (const path of privateImages) {
  assert.ok(!player.has(path));
  assert.ok(master.includes(path.slice(4, -5)));
}
assert.equal(
  new Set(
    ['dock-keeper-a', 'dock-keeper-b', 'repeat-guardian', 'automaton'].map((id) =>
      built.get('art/portrait-' + id + '.webp').toString('base64'),
    ),
  ).size,
  4,
);
assert.ok(
  book.chapters.some((chapter) =>
    chapter.guide.some((entry) => entry.title.includes('Мика Переплёт')),
  ),
);
assert.doesNotMatch(master, /Мика Переплёт/);
for (const chapter of book.chapters)
  for (const entry of chapter.guide)
    if (!entry.title.includes('Мика Переплёт')) assert.ok(master.includes(JSON.stringify(entry)));
const keys = book.chapters.flatMap((c) => c.clues);
assert.equal(book.clues.length, 22);
assert.deepEqual(keys.sort(), book.clues.map((c) => c.key).sort());
for (const clue of book.clues) {
  const chapter = book.chapters.find((c) => c.clues.includes(clue.key));
  assert.equal(chapter.place, clue.location ?? clue.place, clue.key);
  if (clue.key === 'captain-addendum') assert.equal(chapter.number, 10);
}
assert.equal(book.chapters[9].clues.length, 4);
assert.equal(book.handouts.length, 17);
assert.equal(book.people.length, 9);
assert.equal(book.chapters.filter((c) => c.puzzle).length, 12);
for (const level of [4, 5]) assert.ok(master.includes('предложить уровень ' + level));
assert.doesNotMatch(master, /остаётся на 3-м уровне/);
const checks = (await readdir(new URL('.', import.meta.url)))
  .filter((p) => /^verify.*\.mjs$/.test(p))
  .sort();
assert.deepEqual(checks, JSON.parse(await read('scripts/offline-table/checks.json')));
const { scripts } = JSON.parse(await read('package.json'));
assert.doesNotMatch(scripts['offline:check'], /package\.py|:archives|:vps/);
assert.match(await read('.github/workflows/ci.yml'), /pnpm run offline:check/);
assert.match(await read('scripts/ci-local.sh'), /pnpm run offline:check/);
assert.match(
  await read('deploy/Dockerfile'),
  /COPY --from=build \/app\/apps\/web\/build-server \/srv/,
);
