import { groupsOf, inGroup } from '../groups.ts';
import { store } from '../html.ts';
import { written } from './bind.ts';
import type { OwnBook, Scene } from './types.ts';

/**
 * What a table keeps of a story by its places in it (the steps played, the notes in the margin, the
 * ribbon) goes along when the master writes a scene in between, moves a step or takes one out (ADR
 * 0124). A pack never changes under a table; a story does, also in the middle of an evening.
 */
/** The steps of a scene as the book numbers them, by what they are. */
const stepsOf = (scene: Scene): string[] => [
  ...(scene.aloud.trim() ? ['aloud'] : []),
  ...scene.lines.filter(written).map((line) => line.key),
  ...(scene.end.trim() ? ['end'] : []),
];
const scenesOf = (book: OwnBook): Map<string, Scene> =>
  new Map(book.nights.flatMap((night) => night.scenes.map((scene) => [scene.key, scene] as const)));

/** The spreads by the names the client keeps them by (`dm/find.ts` `leafKey`): which is which. */
function leavesOf(book: OwnBook): Map<string, string> {
  return new Map<string, string>([
    ...book.nights.flatMap((night, i): [string, string][] => [
      [`chapter:${String(i + 1)}`, night.key],
      [`ending:${String(i + 1)}`, `${night.key}/end`],
      ...night.scenes.map((scene, n): [string, string] => [
        `scene:${String(i + 1)}:${String(n)}`,
        scene.key,
      ]),
    ]),
    ...book.people.map((person, i): [string, string] => [`people:${String(i)}`, person.key]),
  ]);
}

export function follow(before: OwnBook, after: OwnBook): void {
  const was = scenesOf(before);
  const now = scenesOf(after);
  const from = leavesOf(before);
  const to = new Map([...leavesOf(after)].map(([leaf, key]) => [key, leaf]));
  /** The same spread after the change; null when it was taken out. */
  const moved = (leaf: string): string | null => {
    const key = from.get(leaf);
    return key === undefined ? leaf : (to.get(key) ?? null);
  };
  const changed = [...from].some(([leaf]) => moved(leaf) !== leaf);
  const steps = [...was].filter(
    ([key, scene]) =>
      now.has(key) && stepsOf(scene).join() !== stepsOf(now.get(key) ?? scene).join(),
  );
  if (!changed && !steps.length) return;
  for (const group of groupsOf(after.id)) {
    const id = inGroup(after.id, group.n);
    if (steps.length) {
      const played = store.get<Record<string, number[]>>(`steps-played:${id}`, {});
      const next = { ...played };
      for (const [key, scene] of steps) {
        const marks = played[key];
        if (!marks) continue;
        const names = stepsOf(scene);
        const order = stepsOf(now.get(key) ?? scene);
        next[key] = marks
          .map((n) => order.indexOf(names[n] ?? ''))
          .filter((n) => n >= 0)
          .sort((a, b) => a - b);
      }
      if (JSON.stringify(next) !== JSON.stringify(played)) store.set(`steps-played:${id}`, next);
    }
    if (!changed) continue;
    const notes = store.get<Record<string, string>>(`notes:${id}`, {});
    if (Object.keys(notes).length)
      store.set(
        `notes:${id}`,
        Object.fromEntries(
          Object.entries(notes).flatMap(([leaf, text]) => {
            const at = moved(leaf);
            return at === null ? [] : [[at, text]];
          }),
        ),
      );
    for (const mark of ['page', 'ribbon', 'story']) {
      const leaf = store.get<string | null>(`${mark}key:${id}`, null);
      const at = leaf === null ? null : moved(leaf);
      if (leaf !== null && at !== null && at !== leaf) store.set(`${mark}key:${id}`, at);
    }
  }
}
