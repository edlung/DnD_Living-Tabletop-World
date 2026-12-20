import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** A step of a scene's script as the book's data writes it (ADR 0110, `apps/table/src/data.ts`). */
interface Step {
  readonly kind: string;
  readonly person?: string;
  readonly name?: string;
  readonly clue?: string;
  readonly handout?: string;
}

describe('the scripted evenings of the lighthouse', () => {
  const book = JSON.parse(
    readFileSync(
      new URL('../../fixtures/campaign-library/lighthouse/book.json', import.meta.url),
      'utf8',
    ),
  ) as {
    chapters: { steps?: Step[]; pages: { key: string; steps?: Step[] }[] }[];
    people: { key: string }[];
    clues: { key: string }[];
    handouts: { key: string }[];
  };
  const people = new Set(book.people.map((p) => p.key));
  const clues = new Set(book.clues.map((c) => c.key));
  const handouts = new Set(book.handouts.map((x) => x.key));
  const all = book.chapters.flatMap((c) => [
    ...(c.steps ?? []),
    ...c.pages.flatMap((p) => p.steps ?? []),
  ]);

  it('has every evening scripted: its opening and each scene ending with the scene’s end', () => {
    for (const chapter of book.chapters) {
      expect(chapter.steps?.at(-1)?.kind, `opening ${String(chapter.steps?.length)}`).toBe('end');
      for (const page of chapter.pages) expect(page.steps?.at(-1)?.kind, page.key).toBe('end');
    }
  });

  it('points only at people, clues and handouts the book has', () => {
    expect(all.length).toBeGreaterThan(300);
    for (const step of all) {
      if (step.person) expect(people.has(step.person), step.person).toBe(true);
      if (step.clue) expect(clues.has(step.clue), step.clue).toBe(true);
      if (step.handout) expect(handouts.has(step.handout), step.handout).toBe(true);
      if (step.kind === 'enter' || step.kind === 'talk')
        expect(step.person ?? step.name, JSON.stringify(step)).toBeTruthy();
    }
  });
});
