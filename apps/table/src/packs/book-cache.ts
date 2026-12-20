/** Files kept on this device, shared by the page and the offline service worker. */
const CACHE = 'ltw-table-books';
const marker = (id: string) => `packs/${id}/.kept-version`;
const staging = (id: string) => `packs/${id}/.saving-version`;

function exclusive<T>(id: string, action: () => Promise<T>): Promise<T> {
  return 'locks' in navigator ? navigator.locks.request(`ltw-book:${id}`, action) : action();
}

async function clearBook(cache: Cache, id: string): Promise<void> {
  const prefix = new URL(`packs/${id}/`, location.href).href;
  await cache.delete(marker(id));
  await Promise.all(
    (await cache.keys()).filter((r) => r.url.startsWith(prefix)).map((r) => cache.delete(r)),
  );
}

/** Drop an obsolete complete copy without racing a download in another tab. */
export async function cachedBook(id: string, version: string): Promise<boolean> {
  const cache = await caches.open(CACHE);
  const copy = await cache.match(marker(id));
  if (!copy) return false;
  if ((await copy.text()) === version) return true;
  return exclusive(id, async () => {
    const current = await cache.match(marker(id));
    if (!current) return false;
    if ((await current.text()) === version) return true;
    await clearBook(cache, id);
    return false;
  });
}

export function downloadBook(
  id: string,
  version: string,
  progress: (n: number, total: number) => void,
): Promise<void> {
  return exclusive(id, async () => {
    const cache = await caches.open(CACHE);
    if ((await (await cache.match(marker(id)))?.text()) === version) return;
    if ((await (await cache.match(staging(id)))?.text()) !== version) {
      await clearBook(cache, id);
      await cache.put(staging(id), new Response(version));
    }
    const answer = await fetch(`packs/${id}/files.json`);
    if (!answer.ok) throw new Error(`files of ${id}: ${String(answer.status)}`);
    const files = ((await answer.json()) as string[]).map(
      (path) => new URL(`packs/${id}/${path}`, location.href).href,
    );
    const saved = new Set((await cache.keys()).map((r) => r.url));
    const missing = files.filter((file) => !saved.has(file));
    for (let i = 0; i < missing.length; i += 8) {
      const batch = missing.slice(i, i + 8);
      await cache.addAll(batch);
      progress(files.length - missing.length + i + batch.length, files.length);
    }
    const complete = new Set((await cache.keys()).map((r) => r.url));
    if (!files.every((file) => complete.has(file))) throw new Error(`Incomplete book: ${id}`);
    await cache.put(marker(id), new Response(version));
    await cache.delete(staging(id));
  });
}
