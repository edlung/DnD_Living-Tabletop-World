import choices from '../../../../campaigns/lighthouse/source/table-outcomes.json' with { type: 'json' };
import type { Chapter } from '../data.ts';

const groups: Readonly<Record<string, readonly string[]>> = choices.exclusive;

/** Keep the author's choices available when a device reopens an older copy of this book. */
export function lighthouseChapter(chapter: Chapter): Chapter {
  const conditions = [...(chapter.consequences ?? [])];
  if (chapter.key === 'festival') {
    for (const option of choices.pier) {
      if (!conditions.some((c) => c.if === option.if)) conditions.push(option);
    }
  }
  const register = choices.register;
  const registerPages =
    chapter.key === register.chapter
      ? chapter.pages.map((page) => ({
          ...page,
          ...(page.steps
            ? {
                steps: page.steps.map((step) =>
                  step.handout === register.handout && !step.clue
                    ? { ...step, clue: register.clue }
                    : step,
                ),
              }
            : {}),
        }))
      : undefined;
  const group = groups[chapter.key] ?? [];
  return {
    ...chapter,
    ...(registerPages
      ? { clues: [...new Set([...chapter.clues, register.clue])], pages: registerPages }
      : {}),
    ...(choices.islands.includes(chapter.key) ? { freeOrder: 'islands' } : {}),
    consequences: conditions.map((c) =>
      group.includes(c.if) ? { ...c, group: c.group ?? chapter.key } : c,
    ),
  };
}
