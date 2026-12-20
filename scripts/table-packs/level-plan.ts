/**
 * A book's plan of levels (offline Stage 1650, ADR 0103): the level the heroes play each evening
 * at, for a book that does not say. The heroes begin at the level the book is written for — the
 * third — and rise by milestones: twice in a book of up to nine evenings, three times in a longer
 * one, the evenings shared evenly between the levels. A book that plans its own levels keeps them.
 */
export function plannedLevels(evenings: number, base: number): number[] {
  const rises = evenings >= 10 ? 3 : evenings >= 4 ? 2 : Math.max(0, evenings - 1);
  return Array.from(
    { length: evenings },
    (_, i) => base + Math.floor((i * (rises + 1)) / evenings),
  );
}

/** The chapters with a level each: the book's own where it has one for every evening. */
export function withLevels<T extends { level?: number }>(
  chapters: readonly T[],
  base: number,
): T[] {
  if (chapters.length > 0 && chapters.every((chapter) => typeof chapter.level === 'number'))
    return [...chapters];
  const plan = plannedLevels(chapters.length, base);
  return chapters.map((chapter, i) => ({ ...chapter, level: plan[i] ?? base }));
}
