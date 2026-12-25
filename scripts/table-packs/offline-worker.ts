import { createHash } from 'node:crypto';
import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';

import type { Plugin } from 'vite';

/**
 * Writes `dist/sw.js` after each build (offline Stage 1210, plan §8.1): a service worker that keeps
 * every file of the built app — its page, scripts, styles, fonts, icons and the starter books — so
 * the second open works without a network. Its cache is named by a hash of the file list and
 * sizes, so a new build replaces the old cache instead of mixing with it. Same-origin GETs are
 * answered from the caches first; books added from files never pass through it (they live in
 * IndexedDB and are shown through object URLs). A library build (offline Stage 1330) keeps only the
 * books `packs/precache.json` names; the others are kept when the DM asks for one (the page puts
 * its files into `ltw-table-books`, which no new build deletes).
 */
async function precached(dir: string): Promise<Set<string> | null> {
  try {
    return new Set(
      JSON.parse(await readFile(join(dir, 'packs/precache.json'), 'utf8')) as string[],
    );
  } catch {
    return null;
  }
}
async function filesUnder(dir: string): Promise<{ path: string; size: number }[]> {
  const out: { path: string; size: number }[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile()) continue;
    const full = join(entry.parentPath, entry.name);
    const path = relative(dir, full).split(sep).join('/');
    if (path === 'sw.js' || path.endsWith('.tsbuildinfo') || path.endsWith('.d.ts')) continue;
    out.push({ path, size: (await stat(full)).size });
  }
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

const worker = (
  cache: string,
  files: readonly string[],
) => `/* Written by scripts/table-packs/offline-worker.ts at build time. */
const CACHE = ${JSON.stringify(cache)};
const FILES = ${JSON.stringify(['./', ...files])};
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      for (let i = 0; i < FILES.length; i += 24) await cache.addAll(FILES.slice(i, i + 24));
    }).then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('ltw-table-') && key !== CACHE && key !== 'ltw-table-books').map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});
// The books' dresses and their list lie in a cache of their own (apps/table/src/grimoire/keep.ts,
// ADR 0118): the list from the network while there is one, a picture from any cache first, and what
// was fetched stays.
const LISTS = ['grimoire/files.json', 'packs/pickings.json'];
const dress = async (request, local) => {
  const fresh = LISTS.includes(local);
  const kept = await caches.match(request, { ignoreSearch: true, ignoreVary: true });
  if (kept && !fresh) return kept;
  try {
    const answer = await fetch(request);
    if (answer.ok && answer.status === 200)
      await caches.open('ltw-grimoire').then((cache) => cache.put(request, answer.clone())).catch(() => undefined);
    return answer;
  } catch {
    return kept || Response.error();
  }
};
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // The relay's stream (ADR 0077) is live: never from a cache, never through this worker.
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/relay/')) return;
  // The studio (ADR 0126) answers for itself; only the pictures of heroes who sit at the table may be kept.
  if (url.pathname.startsWith('/studio/') && !url.pathname.startsWith('/studio/v1/pictures/')) return;
  // Extras are separate documents. A failed download must never return the shelf's HTML.
  const local = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (['lighthouse/', 'downloads/', 'illustrated/'].some((path) => local.startsWith(path))) return;
  if (local.startsWith('grimoire/books/') || LISTS.includes(local)) {
    event.respondWith(dress(request, local));
    return;
  }
  event.respondWith(
    caches.match(request, { ignoreSearch: true, ignoreVary: true }).then(
      (hit) => hit || fetch(request).catch(() => (request.mode === 'navigate' ? caches.match('./') : Response.error())),
    ),
  );
});
`;

export function offlineWorker(): Plugin {
  let outDir = 'dist';
  return {
    name: 'ltw:table-offline-worker',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const kept = await precached(outDir);
      // A library's other books stay out of the first open: the DM keeps them one by one.
      const files = (await filesUnder(outDir)).filter((file) => {
        // The lists come fresh while there is a network, and stay once they were asked for.
        if (file.path === 'grimoire/files.json' || file.path === 'packs/pickings.json')
          return false;
        const book = /^(?:packs|grimoire\/books)\/([^/]+)\//.exec(file.path)?.[1];
        return !book || !kept || kept.has(book);
      });
      const hash = createHash('sha256')
        .update(files.map((file) => `${file.path}:${String(file.size)}`).join('\n'))
        .digest('hex')
        .slice(0, 16);
      await writeFile(
        join(outDir, 'sw.js'),
        worker(
          `ltw-table-${hash}`,
          files.map((file) => file.path),
        ),
      );
    },
  };
}
