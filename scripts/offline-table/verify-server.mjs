// Only the network app may become the proxy's document root.
import assert from 'node:assert/strict';
import { readFile, readdir, rename } from 'node:fs/promises';
const root = new URL('../../apps/web/build-server/', import.meta.url);
const input = new URL('historical-index.html', root);
assert.deepEqual((await readdir(root)).sort(), [
  'assets',
  'historical-index.html',
  'table-materials',
]);
const css = await readFile(new URL('../src/visual/campaign-themes/materials.css', root), 'utf8');
const materials = [...css.matchAll(/\/table-materials\/([a-z0-9-]+\.webp)/g)]
  .map(([, file]) => file)
  .sort();
assert.ok(materials.length > 0);
assert.deepEqual((await readdir(new URL('table-materials/', root))).sort(), materials);
for (const name of materials) {
  const webp = await readFile(new URL('table-materials/' + name, root));
  assert.equal(webp.toString('ascii', 8, 12), 'WEBP', name);
}
const html = await readFile(input, 'utf8');
assert.match(html, /<div id="root"><\/div>/);
assert.match(html, /<script type="module"[^>]*src="\/assets\//);
const excluded =
  /window\.DMBook|ltw:offline:|dm-book\.js|materials\.generated\.js|scene-cues\.js|captain-addendum|(?:apps\/web|packages\/ui)\/src\/[\w./-]+\.tsx\b/;
assert.doesNotMatch(html, excluded);
for (const entry of await readdir(new URL('assets/', root), { withFileTypes: true })) {
  assert.ok(
    entry.isFile() && /-[\w-]{8,}\.(?:js|css|webp|png|woff2?|wav|svg|jpe?g)$/.test(entry.name),
    entry.name,
  );
  if (/\.(js|css)$/.test(entry.name))
    assert.doesNotMatch(
      await readFile(new URL('assets/' + entry.name, root), 'utf8'),
      excluded,
      entry.name,
    );
}
await rename(input, new URL('index.html', root));
