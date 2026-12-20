/**
 * Which place a page of the book is set in, for the TV's picture beside it: the first place whose
 * name (any Russian case ending) appears in the page's title, read-aloud or text, or the chapter's
 * own place. Carried over from the demo's tool (docs/design/offline-table/tools/build_data.py).
 */
const stems = (name: string): string[] =>
  (name.toLowerCase().match(/[а-яёa-z]+/g) ?? [])
    .filter((word) => word.length > 2)
    .map((word) => word.slice(0, Math.max(4, word.length - 2)));

export function mentionAt(text: string, name: string): number {
  const parts = stems(name);
  const [first] = parts;
  if (!first) return -1;
  const low = text.toLowerCase();
  let start = 0;
  for (;;) {
    const at = low.indexOf(first, start);
    if (at < 0) return -1;
    const window = low.slice(at, at + 18 * parts.length + 20);
    const startsWord = at === 0 || !/[а-яёa-z]/.test(low.charAt(at - 1));
    if (startsWord && parts.slice(1).every((part) => window.includes(part))) return at;
    start = at + 1;
  }
}

export function firstPlace(
  texts: readonly string[],
  places: Readonly<Record<string, { readonly name: string; readonly img: unknown }>>,
  fallback: string,
): string {
  for (const text of texts) {
    let best: [number, string] | null = null;
    for (const [key, place] of Object.entries(places)) {
      if (!place.img) continue;
      const at = mentionAt(text, place.name);
      if (at >= 0 && (!best || at < best[0] || (at === best[0] && key < best[1]))) best = [at, key];
    }
    if (best) return best[1];
  }
  return fallback;
}

/**
 * The place a scene is set in: the one the book names for it (`page.place`, 2026-12-20), else the
 * first its words mention. A named place the book does not have is an error, not a guess.
 */
export function scenePlace(
  page: { title: string; readAloud: string; text: string; place?: string },
  places: Parameters<typeof firstPlace>[1],
  fallback: string,
): string {
  if (page.place === undefined)
    return firstPlace([page.title, page.readAloud, page.text], places, fallback);
  if (!places[page.place]) throw new Error(`«${page.title}»: no such place ${page.place}`);
  return page.place;
}
