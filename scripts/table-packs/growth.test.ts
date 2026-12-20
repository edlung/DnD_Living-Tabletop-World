import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import type { Growth } from '../../apps/table/src/growth/types.ts';
import { GROWTH_FILE, growthProblems } from './growth.ts';

/** The shelf's Lighthouse, whose file the other books follow. */
const read = (): unknown =>
  JSON.parse(readFileSync(`campaigns/lighthouse/${GROWTH_FILE}`, 'utf8')) as unknown;
const book = JSON.parse(readFileSync('fixtures/campaign-library/lighthouse/book.json', 'utf8')) as {
  chapters: { pages: { key: string }[] }[];
};
const scenes = book.chapters.flatMap((chapter) => chapter.pages.map((page) => page.key));
const heroes = ['finn', 'tess', 'asya', 'mika'];

type Draft = { -readonly [K in keyof Growth]: Record<string, Record<string, never>> };
const broken = (change: (draft: Draft) => void): string[] => {
  const draft = read() as Draft;
  change(draft);
  return growthProblems(draft, heroes, scenes);
};

describe('a book’s file of its heroes’ paths', () => {
  it('has two paths for every hero and a word for every two of them', () => {
    expect(growthProblems(read(), heroes, scenes)).toEqual([]);
  });

  it('is refused when a hero or a pair is missing, or is not the book’s', () => {
    expect(growthProblems(read(), [...heroes, 'nina'], scenes)).toEqual([
      'heroes.nina: нет',
      'pacts.finn+nina: нет',
      'pacts.nina+tess: нет',
      'pacts.asya+nina: нет',
      'pacts.mika+nina: нет',
    ]);
    expect(growthProblems(read(), ['finn', 'tess', 'asya'], scenes)).toContain(
      'heroes.mika: лишнее',
    );
    expect(growthProblems(null, heroes, scenes)[0]).toBe('growth: не объект');
  });

  it('is refused for an empty, long or stray text, and for a scene the book does not have', () => {
    const problems = broken((draft) => {
      const finn = draft.heroes['finn'] as unknown as { paths: Record<string, unknown>[] };
      Object.assign(finn.paths[0] as object, {
        title: ' ',
        effect: 'я'.repeat(300),
        deedAt: { 'no-such-scene': 'Сыграйте здесь.' },
        threads: ['одно'],
        level: 'больше',
      });
      (finn.paths[1] as { key: string }).key = 'bridge';
    });
    expect(problems).toEqual([
      'heroes.finn.paths[0].level: лишнее поле',
      'heroes.finn.paths[0].title: нет текста',
      'heroes.finn.paths[0].effect: 300 знаков, предел 260',
      'heroes.finn.paths[0].threads: продолжений 1, нужно 3',
      'heroes.finn.paths[0].deedAt.no-such-scene: такой сцены в книге нет',
      'heroes.finn.paths[1].key: повтор',
    ]);
  });

  it('is refused when a technique is prompted before the deed that opens it', () => {
    const problems = broken((draft) => {
      const finn = draft.heroes['finn'] as unknown as { paths: Record<string, unknown>[] };
      Object.assign(finn.paths[0] as object, {
        deedAt: { [scenes[5] ?? '']: 'Сыграйте поступок здесь.' },
        skillAt: { [scenes[4] ?? '']: 'Примените приём здесь.' },
      });
    });
    expect(problems).toEqual([
      'heroes.finn.paths[0].skillAt: приём подсказан раньше поступка, который его открывает',
    ]);
  });
});
